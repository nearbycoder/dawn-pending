// Real-time integration checks. No observer, replacement rAF or save injection.
import test,{before,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {launch} from './client.mjs'
import {serve} from '../../scripts/serve.mjs'

const local=process.env.BASE_URL?null:await serve()
const base=process.env.BASE_URL||local.url
let browser
before(async()=>{browser=await launch()})
after(async()=>{
  await browser?.close()
  local?.server.close()
})

async function visit(t,width,height,touch=false,url=base){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  t.after(async()=>{await context.close();assert.deepEqual(errors,[])})
  await page.goto(url)
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  return page
}
async function playing(page,width){
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.35)
  await page.waitForFunction(()=>document.querySelector('track').readyState===2)
  const info=await page.locator('video').evaluate(v=>({
    sound:v.webkitAudioDecodedByteCount>0&&!v.muted,duration:v.duration,
    width:v.videoWidth,track:v.textTracks[0].language,count:v.textTracks[0].cues.length,
    fastestCue:Math.max(...[...v.textTracks[0].cues].map(c=>[...c.text].length/(c.endTime-c.startTime))),
    line:[...v.textTracks[0].cues].find(c=>c.startTime<=27.5&&c.endTime>27.5)?.text,
    bounds:v.getBoundingClientRect().bottom<=innerHeight
  }))
  assert.equal(info.sound,true)
  assert.ok(Math.abs(info.duration-48)<.1)
  assert.equal(info.width,width)
  assert.equal(info.track,'en')
  assert.equal(await page.locator('video').evaluate(v=>v.textTracks[0].mode),'showing')
  assert.equal(info.count,19)
  assert.ok(info.fastestCue<20)
  assert.match(info.line,/undid breakfast/)
  return info
}

for(const [w,h,touch] of [[1440,900,false],[390,844,true],[568,320,true]]){
  test('watch, seek and close the voiced film · '+w+'×'+h,async t=>{
    const page=await visit(t,w,h,touch)
    const cta=page.getByRole('link',{name:'Watch trailer'})
    if(touch)await cta.tap()
    else await cta.click()
    assert.equal(await page.locator('#film').isVisible(),true)
    const info=await playing(page,touch?1280:1920)
    assert.equal(info.bounds,true)
    const gap=await page.locator('#film').evaluate(dialog=>{
      return dialog.clientHeight-[...dialog.children].reduce((h,item)=>h+item.offsetHeight,0)
    })
    assert.ok(Math.abs(gap)<3,'trailer dialog has '+gap+' px of blank space')
    await page.locator('video').evaluate(v=>{v.currentTime=45})
    await page.waitForFunction(()=>{
      const v=document.querySelector('video')
      return !v.seeking&&v.currentTime>45.1&&v.webkitDecodedFrameCount>1
    })
    const close=page.getByRole('button',{name:'Close trailer'})
    assert.ok(await close.evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight+1))
    if(touch)await close.tap()
    else await page.keyboard.press('Escape')
    await page.waitForFunction(()=>!document.querySelector('dialog#film').open&&document.querySelector('video').paused)
    await page.getByRole('link',{name:'Play now',exact:true}).click()
    await page.locator('[data-do=start]').waitFor({state:'visible'})
    assert.equal(page.url(),base+'play/')
  })
}
test('direct film page has a working player and a complete text alternative',async t=>{
  const page=await visit(t,1024,768,false,base+'trailer/')
  await page.locator('video').evaluate(v=>v.play())
  await playing(page,1920)
  assert.equal(await page.locator('#transcript dt').count(),9)
  assert.equal(await page.locator('a[download]').count(),4)
  await page.getByRole('link',{name:'Read transcript'}).click()
  assert.ok(page.url().endsWith('#transcript'))
})
test('six screen gallery, captions, four input guides and hidden visitors',async t=>{
  const page=await visit(t,1160,760)
  const $=s=>page.locator(s)
  await $('.sunspot').click()
  assert.equal(await $('#whisper').innerText(),'Five more minutes.')
  await $('#breakfast').click()
  await page.waitForFunction(()=>document.querySelector('#aside').currentTime>.1)
  await $('#breakfast').click()
  assert.equal(await $('#aside').evaluate(v=>v.paused),true)
  await $('#zoom').click()
  assert.ok(await $('#lightbox').isVisible())
  const sources=new Set()
  for(let i=0;i<6;i++){
    sources.add(await $('#big').evaluate(async img=>{await img.decode();return img.currentSrc}))
    assert.equal(await $('#district').textContent(),await $('#caption').textContent())
    await page.keyboard.press('ArrowRight')
  }
  assert.equal(sources.size,6)
  await page.keyboard.press('Escape')
  await $('#keyboard-tab').focus()
  for(const name of ['touch','mouse','gamepad','keyboard']){
    await page.keyboard.press('ArrowRight')
    assert.ok(await $('#'+name).isVisible())
    assert.equal(await $('[role=tab][aria-selected=true]').getAttribute('aria-controls'),name)
  }
  await $('#diagram').click()
  assert.equal(await $('#diagram').getAttribute('aria-pressed'),'false')
  await $('#knock').focus()
  await page.keyboard.press('Enter')
  assert.match(await $('#bark').innerText(),/Six ears/)
  await $('#knock img').evaluate(img=>img.decode())
  await $('#knock').click()
  assert.equal(await $('#bark').textContent(),'')
})
async function swipe(page,el,points,cancel=false){
  const {x,y,width,height}=await el.boundingBox()
  const cdp=await page.context().newCDPSession(page)
  try{
    for(const [i,[u,v]] of points.entries()){
      await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',
        touchPoints:[{x:x+width*u,y:y+height*v}]})
    }
    await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})
  }finally{await cdp.detach()}
}

test('small screen touch controls and gallery swipe',async t=>{
  const page=await visit(t,320,568,true)
  assert.ok(await page.locator('#touch').isVisible())
  await page.locator('#zoom').scrollIntoViewIfNeeded()
  await swipe(page,page.locator('#zoom'),Array.from({length:8},(_,i)=>[.8-i*.09,.5]))
  assert.equal(await page.locator('#slide').innerText(),'02 / 06')
  assert.equal(await page.locator('#lightbox').isVisible(),false)
  await page.locator('#zoom').tap()
  await page.getByRole('button',{name:'Close gallery'}).tap()
  await page.locator('#knock').tap()
  assert.match(await page.locator('#bark').innerText(),/Six ears/)
})

test('a tap immediately after a fast swipe opens exactly once without a compatibility click',async t=>{
  const page=await visit(t,320,568,true)
  const zoom=page.locator('#zoom'),box=page.locator('#lightbox')
  await zoom.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}))
  await box.evaluate(el=>{
    window.galleryEvents=[]
    el.addEventListener('beforetoggle',e=>window.galleryEvents.push(e.newState))
  })
  const {x,y,width:w,height:h}=await zoom.boundingBox()
  await swipe(page,zoom,[[.88,.5],[.55,.5],[.12,.5]])
  assert.equal(await page.locator('#slide').textContent(),'02 / 06')
  assert.equal(await box.isVisible(),false)
  // Some Chromium builds suppress the next tap's compatibility click after
  // a fling. Reproduce that policy even when the test machine sends one.
  await zoom.evaluate(el=>{
    el.addEventListener('touchend',e=>e.preventDefault(),{once:true,passive:false})
    el.addEventListener('click',()=>window.galleryEvents.push('click'),{once:true})
  })
  await page.touchscreen.tap(x+w/2,y+h/2)
  assert.equal(await box.isVisible(),true)
  assert.equal(await page.locator('#caption').textContent(),'The cargo lift')
  assert.equal(await page.locator('#big').getAttribute('src'),'media/lift.jpg')
  await box.getByRole('button',{name:'Close gallery'}).tap()
  assert.equal(await box.isVisible(),false)
  assert.deepEqual(await page.evaluate(()=>window.galleryEvents),['open','closed'])
  assert.equal(await page.evaluate(()=>document.activeElement.id),'zoom')
})

test('a normal touch cannot click through the new backdrop and enlarged swipes still work',async t=>{
  const page=await visit(t,320,568,true)
  const zoom=page.locator('#zoom'),box=page.locator('#lightbox')
  await zoom.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}))
  // This tap is outside the bounds of the centred dialog it will open.
  await zoom.tap({position:{x:24,y:24}})
  assert.equal(await box.isVisible(),true)
  assert.equal(await page.locator('#caption').textContent(),'The fish market')
  await swipe(page,page.locator('#big'),[[.18,.55],[.42,.5],[.84,.5]])
  assert.equal(await page.locator('#caption').textContent(),'The sky socket')
  assert.equal(await page.locator('#slide').textContent(),'06 / 06')
  await page.touchscreen.tap(25,25)
  assert.equal(await box.isVisible(),false)
})

test('cancelled touches, short drags and vertical scrolling never zoom or change scenes',async t=>{
  const page=await visit(t,320,568,true)
  const zoom=page.locator('#zoom')
  await zoom.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  const y=await page.evaluate(()=>scrollY)
  await swipe(page,zoom,[[.87,.5],[.44,.5],[.15,.5]],true)
  await swipe(page,zoom,[[.5,.5],[.6,.5],[.5,.5]])
  await swipe(page,zoom,[[.55,.9],[.53,.63],[.51,.35],[.5,.12]])
  await page.waitForFunction(top=>scrollY>top+5,y,{timeout:2000})
  assert.equal(await page.locator('#lightbox').isVisible(),false)
  assert.equal(await page.locator('#slide').textContent(),'01 / 06')
})

test('a mouse drag skips zoom while keyboard and subsequent clicks still open the selection',async t=>{
  const page=await visit(t,1160,760)
  const zoom=page.locator('#zoom'),box=page.locator('#lightbox')
  await zoom.scrollIntoViewIfNeeded()
  const {x,y,width:w,height:h}=await zoom.boundingBox()
  await page.mouse.move(x+w*.85,y+h/2)
  await page.mouse.down()
  await page.mouse.move(x+w*.15,y+h/2,{steps:6})
  await page.mouse.up()
  assert.equal(await box.isVisible(),false)
  assert.equal(await page.locator('#slide').textContent(),'02 / 06')
  await zoom.focus()
  for(const key of ['Enter','Space']){
    await page.keyboard.press(key)
    assert.equal(await box.isVisible(),true)
    assert.equal(await page.locator('#caption').textContent(),'The cargo lift')
    await page.keyboard.press('Escape')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'zoom')
  }
  await zoom.click()
  assert.equal(await box.isVisible(),true)
})

test('play in a foreign frame, resize in place, pause on blur and fetch CORS media',async t=>{
  // A real, separate HTTP origin. allow-same-origin is a common host setting
  // for cross-origin iframes. Storage denial is exercised in player.test.
  const server=createServer((req,res)=>{
    res.setHeader('Content-Type','text/html')
    res.end(`<!doctype html><meta charset="utf-8"><title>Host</title>
      <style>iframe{display:block;border:0}body{margin:0}</style>
      <iframe width="820" height="498" src="${base}play/" title="Game" allow="autoplay; gamepad; fullscreen"></iframe>
      <button>Outside</button>`)
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>{server.close()})
  const page=await visit(t,1080,850,false,'http://127.0.0.1:'+server.address().port+'/')
  const frame=page.frameLocator('iframe')
  await frame.locator('[data-do=start]').click()
  await frame.locator('body[data-mode=play]').waitFor()
  await frame.locator('#prompt').filter({hasText:'kick off the pier'}).waitFor()
  await page.keyboard.press('Space',{delay:100})
  await frame.locator('#cup').waitFor({state:'visible',timeout:5000})
  await page.locator('iframe').evaluate(el=>{el.width=370;el.height=728})
  await frame.locator('#city').evaluate(el=>new Promise(resolve=>{
    const ro=new ResizeObserver(()=>{
      if(el.clientWidth===370&&el.clientHeight===728){ro.disconnect();resolve()}
    })
    ro.observe(el)
  }))
  await page.getByRole('button',{name:'Outside'}).click()
  await frame.locator('body[data-mode=pause]').waitFor()
  await frame.getByRole('button',{name:'Resume',exact:true}).click()
  await frame.locator('body[data-mode=play]').waitFor()
  const cors=await page.evaluate(async base=>{
    const data=async file=>{
      const r=await fetch(base+file,{headers:file.endsWith('.mp4')?{Range:'bytes=0-63'}:{}})
      const bytes=await r.arrayBuffer()
      return [r.status,bytes.byteLength,new TextDecoder().decode(bytes.slice(0,16))]
    }
    return Promise.all(['trailer.mp4','trailer.en.vtt','audio/breakfast.mp3','play/dawn.wasm','media/cover.jpg'].map(data))
  },base)
  assert.deepEqual(cors.map(x=>x[0]),[206,200,200,200,200])
  assert.equal(cors[0][1],64)
  assert.match(cors[0][2],/ftyp/)
  assert.match(cors[1][2],/^WEBVTT/)
  assert.match(cors[3][2],/^\x00asm/)
})

test('cross-origin arcade can play the video with English captions and the voice clip',async t=>{
  const host=createServer((req,res)=>{
    res.setHeader('Content-Type','text/html')
    res.end(`<!doctype html><meta charset="utf-8"><title>Media host</title>
      <video controls width="700" crossorigin="anonymous" src="${base}trailer.mp4">
      <track kind="captions" srclang="en" label="English" src="${base}trailer.en.vtt" default></video>
      <audio crossorigin="anonymous" src="${base}audio/breakfast.mp3"></audio>`)
  })
  await new Promise(resolve=>host.listen(0,'127.0.0.1',resolve))
  t.after(()=>host.close())
  const page=await visit(t,920,680,false,'http://127.0.0.1:'+host.address().port+'/')
  await page.locator('video').evaluate(v=>v.play())
  await playing(page,1920)
  await page.locator('video').evaluate(v=>{v.currentTime=27.05})
  await page.waitForFunction(()=>document.querySelector('video').textTracks[0].activeCues[0]?.text.includes('undid breakfast'))
  await page.locator('video').evaluate(v=>v.pause())
  await page.locator('audio').evaluate(a=>a.play())
  await page.waitForFunction(()=>document.querySelector('audio').currentTime>.3)
  assert.ok(await page.locator('audio').evaluate(a=>a.webkitAudioDecodedByteCount>0&&Math.abs(a.duration-2.74)<.09))
})

test('touch input in a storage-free sandbox leaves the host scroll position alone',async t=>{
  const server=createServer((req,res)=>{
    res.setHeader('Content-Type','text/html')
    res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <title>Phone</title><style>body{margin:0;height:180vh}iframe{border:none;width:100%}</style>
      <iframe height="640" sandbox="allow-scripts" allow="autoplay" src="${base}play/"></iframe>`)
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const page=await visit(t,390,844,true,'http://127.0.0.1:'+server.address().port+'/')
  const frame=page.frameLocator('iframe')
  await frame.locator('#title').waitFor()
  assert.match(await frame.locator('#title .save-note').textContent(),/Storage unavailable/)
  await frame.locator('[data-do=start]').tap()
  await frame.locator('#prompt').filter({hasText:'Tap the sun'}).waitFor()
  await frame.locator('.hold[data-input=rays]').tap()
  await frame.locator('#cup').waitFor({state:'visible',timeout:5000})
  await frame.locator('[data-do=pause]').tap()
  await frame.locator('#pause').waitFor()
  assert.equal(await page.evaluate(()=>scrollY),0)
})

if(process.env.BROWSERS?.split(',').includes('webkit')){
  test('WebKit initially displays captions and respects a viewer who turns them off',async t=>{
    const safari=await launch('webkit')
    t.after(()=>safari.close())
    const page=await safari.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    for(const path of ['','trailer/']){
      await page.goto(base+path)
      const watch=page.getByRole('link',{name:'Watch trailer'})
      const vid=page.locator('video')
      if(path)await vid.evaluate(v=>v.play())
      else await watch.tap()
      await page.waitForFunction(()=>{
        const v=document.querySelector('video')
        return v.currentTime>.15&&v.textTracks[0]?.cues?.length===19
      })
      assert.equal(await vid.evaluate(v=>v.textTracks[0].mode),'showing')
      await vid.evaluate(v=>{v.pause();v.textTracks[0].mode='disabled'})
      if(!path){
        await page.getByRole('button',{name:'Close trailer'}).tap()
        await watch.tap()
      }else await vid.evaluate(v=>v.play())
      assert.equal(await vid.evaluate(v=>v.textTracks[0].mode),'disabled')
    }
  })
}
