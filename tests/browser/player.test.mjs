import test,{before,after} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {launch,client,route} from './client.mjs'
import {serve} from '../../scripts/serve.mjs'
import {lines} from '../../public/audio/cues.js'

const local=process.env.BASE_URL?null:await serve()
const base=process.env.BASE_URL||local.url
const engines=(process.env.BROWSERS||'chromium').split(',')
const builds={}
const escape=[[33,1,0],[8,0,1]]
const digest=data=>createHash('sha256').update(data).digest('hex')
const session=async (t,opts={},browser=builds.chromium)=>{
  const c=await client(browser,base,opts)
  t.after(async()=>{await c.close();assert.deepEqual(c.errors,[])})
  return c
}
const slot='dawn-pending/1'
const read=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot)

before(async()=>{
  for(const name of engines)builds[name]=await launch(name)
})
after(async()=>{
  for(const browser of Object.values(builds))await browser.close()
  local?.server.close()
})

test('exact shipped Wasm at the player URL',async()=>{
  const r=await fetch(base+'play/dawn.wasm',{cache:'no-store'})
  assert.equal(r.ok,true)
  assert.match(r.headers.get('content-type'),/application\/wasm/)
  assert.equal(digest(new Uint8Array(await r.arrayBuffer())),digest(readFileSync('public/play/dawn.wasm')))
})
for(const engine of engines){
  const profiles=engine==='chromium'?[
    ['keys',1280,720],['mouse',1000,670],['touch',390,844],['touch',568,320],['touch',768,1024],['pad',1280,800],
  ]:[['keys',1152,648]]
  for(const [input,width,height] of profiles){
    test([engine,input,width+'×'+height,'full climb and replay'].join(' · '),async t=>{
      const c=await session(t,{input,width,height},builds[engine])
      await c.begin()
      assert.equal((await c.state()).mode,'play')
      const finish=await c.run(route('sunrise'))
      assert.equal(finish.input,input)
      assert.equal(finish.won,1)
      assert.equal(finish.breakfast,1)
      assert.equal(finish.ticks,5097)
      assert.equal(finish.calls,5097)
      assert.equal(finish.mode,'finale')
      assert.equal(finish.launches,24)
      const memory=await read(c.page)
      assert.equal(memory.wins,1)
      assert.equal(memory.served,1)
      assert.equal(memory.fastest,5097)
      assert.equal(memory.run,null)
      await c.send(0,0)
      await c.frames(2940)
      assert.equal((await c.state()).mode,'results')
      assert.match(await c.page.locator('#numbers').innerText(),/00:42.475/)
      assert.ok(await c.page.locator('#badge').isVisible())
      if(process.env.SHOTS)await c.screenshot([engine,input,width,'results'].join('-'))
      if(input==='pad')await c.press(0)
      else if(input==='keys')await c.page.keyboard.press('Enter')
      else await c.click('new')
      await c.frames()
      const replay=await c.run([[140,0,0]])
      assert.equal(replay.ticks,140)
      assert.equal(replay.won,0)
      assert.equal(replay.ground,1)
      assert.equal((await read(c.page)).wins,1)
    })
  }
}

if(engines.includes('chromium')){
  test('mistimed lock falls to the sea, loses breakfast, then kicks off again',async t=>{
    const c=await session(t)
    await c.begin()
    const socket=await c.run(route('socket'))
    assert.equal(socket.socket,1)
    assert.ok(await c.page.locator('#cup').isVisible())
    assert.equal(socket.aligned,1)
    const past=await c.run([escape[0]])
    assert.equal(past.aligned,0)
    const deep=await c.run([escape[1],[620,0,0]])
    assert.equal(deep.misses,1)
    assert.equal(deep.ground,0)
    assert.equal(deep.breakfast,-1)
    assert.ok(await c.page.locator('#cup').isHidden())
    assert.equal(deep.deepest,3968)
    assert.equal((await c.run([[1,0,1]])).event,2)
    await c.page.keyboard.press('Escape')
    assert.equal((await read(c.page)).deepest,3968)
  })

  test('mid-fall save and reload, no pause drift, full-speed cable catch',async t=>{
    const c=await session(t,{input:'mouse'})
    await c.begin()
    const drop=await c.run([...route('socket'),...escape,[130,0,0]])
    assert.equal(drop.vy,-1010)
    // Dispatch focus loss while the pointer is stationary.
    await c.page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await c.frames(650)
    const paused=await c.state()
    assert.equal(paused.mode,'pause')
    assert.equal(paused.ticks,drop.ticks)
    await c.page.reload()
    await c.ready()
    assert.match(await c.page.locator('#start-label').textContent(),/Continue/)
    await c.begin()
    const restored=await c.state()
    for(const key of ['x','y','angle','vx','vy','spin','ticks','misses'])assert.equal(restored[key],drop[key])
    const save=await c.run([[48,0,0],[60,1,1],[45,0,0]])
    assert.equal(save.catches,1)
    assert.equal(save.ground,19)
    assert.equal(save.breakfast,1)
  })

  test('touch rescue, pause mid-hook, resume with grip and roll up',async t=>{
    const c=await session(t,{input:'touch',width:393,height:852})
    await c.begin()
    const hooked=await c.run([...route('socket'),...escape,[52,0,0],[8,0,1]])
    assert.equal(hooked.hook,26)
    assert.equal(hooked.catches,1)
    await c.send(0,0)
    await c.click('pause')
    await c.page.reload()
    await c.ready()
    await c.begin()
    await c.frames(130)
    const hanging=await c.state()
    assert.equal(hanging.hook,26)
    assert.equal(hanging.ticks,hooked.ticks)
    const rescued=await c.run([[65,1,1],[80,0,0]])
    assert.equal(rescued.ground,26)
    assert.equal(rescued.catches,1)
  })

  test('gamepad menu, levels, D-pad and stick, retry and disconnect',async t=>{
    const c=await session(t,{input:'pad'})
    await c.press(13) // first focus
    await c.press(13)
    await c.press(13)
    await c.press(0)
    assert.equal((await c.state()).mode,'settings')
    await c.press(0)
    await c.press(13)
    await c.press(14)
    const prefs=(await read(c.page)).options
    assert.equal(prefs.muted,true)
    assert.equal(prefs.speech,95)
    await c.press(1)
    await c.press(0)
    await c.frames(150)
    assert.equal((await c.state()).mode,'play')
    await c.page.evaluate(()=>window.observer.stick(-.97,0))
    await c.frames(27)
    assert.ok((await c.state()).vx<0)
    await c.page.evaluate(()=>window.observer.stick(0,0))
    await c.down([3])
    await c.frames(106)
    assert.ok((await c.state()).ticks<40)
    await c.down([])
    await c.press(9)
    assert.equal((await c.state()).mode,'pause')
    await c.press(1)
    assert.equal((await c.state()).mode,'play')
    await c.page.evaluate(()=>{
      const e=new Event('gamepaddisconnected')
      Object.defineProperty(e,'gamepad',{value:{index:0}})
      dispatchEvent(e)
    })
    assert.equal((await c.state()).mode,'pause')
  })

  test('settings, captions, sound on first gesture, story and records',async t=>{
    const c=await session(t,{smallMotion:true})
    await c.click('settings')
    assert.equal(await c.page.locator('[name=reduced]').isChecked(),true)
    await c.click('#settings input[name=timer]')
    await c.click('back')
    await c.begin()
    await c.page.waitForFunction(()=>window.observer.audio.filter(a=>a.loop).length>=2,null,{polling:35,timeout:12000})
    await c.frames(320)
    assert.equal(await c.page.locator('#caption span').textContent(),lines.sky[2])
    assert.ok(await c.page.locator('#clock').isVisible())
    assert.ok(await c.page.evaluate(()=>window.observer.audio.some(a=>a.length===4.49&&a.offset===0)))
    await c.page.keyboard.press('m')
    assert.equal((await read(c.page)).options.muted,true)
    await c.page.keyboard.press('m')
    await c.run(route('sunrise').slice(1))
    assert.equal((await c.state()).mode,'finale')
    // Finish the line that was in progress at lock before the coda.
    for(let i=0;i<18;i++){
      if(await c.page.locator('#caption span').textContent()===lines.view[2])break
      await c.frames(60)
    }
    assert.equal(await c.page.locator('#caption span').textContent(),lines.view[2])
    await c.click('skip')
    await c.click('records')
    assert.match(await c.page.locator('#records-list').innerText(),/00:44.141/)
    await c.click('log')
    assert.match(await c.page.locator('#chapters').innerText(),/lamp oil/)
    await c.click('#chapters h3:first-child button')
    assert.match(await c.page.locator('#chapters .reading').innerText(),/there you are/)
    await c.click('#chapters h3:first-child button')
    assert.equal(await c.page.locator('#chapters .reading').count(),0)
    await c.click('back')
    await c.click('back')
    assert.equal((await c.state()).mode,'results')
    await c.page.reload()
    await c.ready()
    assert.equal(await c.page.locator('#title .records').isVisible(),true)
    assert.ok((await read(c.page)).options.timer)
  })

  test('storage denied, touch reorientation, retry and new game',async t=>{
    const c=await session(t,{denied:true,input:'touch',width:320,height:568})
    assert.match(await c.page.locator('#title .save-note').textContent(),/Storage unavailable/)
    await c.begin()
    const first=await c.run(route('opening'))
    assert.equal(first.ground,5)
    await c.page.setViewportSize({width:568,height:320})
    const next=await c.run(route('rack').slice(route('opening').length))
    assert.equal(next.ground,7)
    await c.click('pause')
    await c.click('restart')
    await c.click('new')
    await c.frames()
    assert.equal((await c.state()).ticks,0)
    await c.run([[120,0,0],[6,0,1],[160,0,0]])
    assert.equal((await c.state()).ground,2)
  })
}
