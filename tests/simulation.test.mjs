import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {FIELDS,openGame} from '../public/play/engine.js'

const bytes = readFileSync(new URL('../public/play/dawn.wasm',import.meta.url))
const route = name => JSON.parse(readFileSync(new URL('replays/'+name+'.json',import.meta.url)))
const escape = [[33,1,0],[8,0,1]]
function play(game, inputs) {
  const log = [], s = game.state
  for (const [n,turn,held] of inputs) {
    assert.ok(n>0 && Number.isInteger(n) && [-1,0,1].includes(turn) && [0,1].includes(held))
    for(let i=0;i<n;i++) {
      const entrySpeed = s.vy
      game.step(turn,held)
      if (s.event) log.push({tick:s.ticks, id:s.event, floor:s.ground, entrySpeed, altitude:s.y})
    }
  }
  return log
}

test('the shipped module owns the geometry and has no host imports', async()=>{
  const compiled = await WebAssembly.compile(bytes)
  assert.deepEqual(WebAssembly.Module.imports(compiled),[])
  assert.ok(WebAssembly.Module.exports(compiled).some(e=>e.name==='dawn_step'))
  const g = await openGame(bytes)
  assert.equal(g.beams.length,33)
  assert.equal(g.rules.dt,1/120)
  assert.equal(g.beams[29].low+g.rules.rim,g.rules.sky)
  assert.equal(g.snapshot().length,FIELDS.length)
  await assert.rejects(openGame(new Uint8Array([0,0,1])))
})

test('a new wheel reaches every district and wins with ordinary controls', async()=>{
  const g=await openGame(bytes), s=g.state
  const log=play(g,route('sunrise'))
  const floor=new Set(log.map(e=>e.floor))
  for(const n of [2,3,5,7,9,11,14,17,19,21,24,26,29])assert.ok(floor.has(n),'missing floor '+n)
  assert.ok(log.filter(e=>e.id===8).length>=6)
  assert.equal(s.won,1)
  assert.equal(s.breakfast,1)
  assert.equal(s.ticks,5097)
  assert.equal(s.y,g.rules.sky)
  assert.equal(s.aligned,1)
  assert.equal(log.at(-1).id,13)
  const ending=g.snapshot()
  g.step(-1,false)
  assert.deepEqual(g.snapshot(),ending)
  g.reset()
  assert.equal(s.ticks,0)
  assert.equal(s.won,0)
  play(g,route('sunrise'))
  assert.deepEqual(g.snapshot(),ending)
})

test('the slanted roof bypasses the rack without skipping physics',async()=>{
  const g=await openGame(bytes)
  const log=play(g,route('shortcut'))
  assert.ok(log.some(e=>e.floor===6))
  assert.ok(!log.some(e=>e.id===8))
  assert.equal(g.state.ground,7)
})

test('a mistake costs the entire climb and leaves control at the water',async()=>{
  const g=await openGame(bytes),s=g.state
  play(g,route('socket'))
  assert.equal(s.socket,1)
  const log=play(g,[...escape,[620,0,0]])
  assert.ok(log.some(e=>e.id===12))
  assert.equal(s.ground,0)
  assert.equal(s.breakfast,-1)
  assert.equal(s.misses,1)
  assert.equal(s.deepest,3968)
  assert.equal(s.falls,1)
  play(g,[[1,0,1]])
  assert.ok(s.vy>650)
})

test('a real socket fall can be interrupted by a hook or wire at full speed',async()=>{
  for(const [floor,extra,code] of [
    [26,[[52,0,0],[8,0,1],[65,1,1],[80,0,0]],6],
    [19,[[178,0,0],[60,1,1],[45,0,0]],9],
  ]){
    const g=await openGame(bytes)
    const log=play(g,[...route('socket'),...escape,...extra])
    const save=log.find(e=>e.id===code)
    assert.equal(save.entrySpeed,-g.rules.terminal)
    assert.equal(g.state.ground,floor)
    assert.equal(g.state.catches,1)
    assert.equal(g.state.breakfast,1)
    assert.ok(g.state.deepest>500)
  }
})

test('a save mid-fall restores the exact future, and malformed saves are refused',async()=>{
  const g=await openGame(bytes), h=await openGame(bytes)
  play(g,[...route('socket'),...escape,[130,0,0]])
  const saved=JSON.parse(JSON.stringify(g.snapshot()))
  assert.equal(h.restore(saved),true)
  const input=[[48,0,0],[60,1,1],[45,0,0]]
  play(g,input);play(h,input)
  assert.deepEqual(h.snapshot(),g.snapshot())
  for(const bad of [null,[],[NaN,...saved.slice(1)],saved.map((v,i)=>FIELDS[i]==='hook'?999:v)])assert.equal(h.restore(bad),false)
})

test('fuzzed input cannot escape the chart or tunnel through the water',async()=>{
  const g=await openGame(bytes),s=g.state
  let rng=814279
  const rand=()=>((rng=(Math.imul(1664525,rng)+1013904223)>>>0)/4294967296)
  const checkpoints=[g.snapshot()]
  for(const [n,turn,h] of route('sunrise')) {
    for(let k=0;k<n;k++)g.step(turn,h)
    if(!s.won)checkpoints.push(g.snapshot())
  }
  for(let trial=0;trial<3200;trial++){
    assert.ok(g.restore(checkpoints[Math.floor(rand()*checkpoints.length)]))
    for(let n=0;n<32;n++){
      const d=Math.floor(rand()*3)-1, b=rand()<0.37
      for(let k=0;k<25;k++)g.step(d,b)
      assert.ok(s.x>=0 && s.x<=g.rules.width && s.y>=-72 && s.y<=g.rules.sky+400, JSON.stringify({trial,n,...s}))
      assert.ok(g.snapshot().every(Number.isFinite))
    }
  }
})

test('the entire climb works with controls sampled in tenths of a second',async()=>{
  const g=await openGame(bytes)
  const inputs=route('winding')
  for(const [duration] of inputs)assert.equal(duration%12,0)
  play(g,inputs)
  assert.equal(g.state.ticks,9745)
  assert.equal(g.state.won,1)
  assert.equal(g.state.breakfast,1)
})

test('the trailer run loses a whole morning, recovers and wins without resetting',async()=>{
  const g=await openGame(bytes)
  const log=play(g,route('shutters'))
  assert.equal(g.state.won,1)
  assert.equal(g.state.ticks,12059)
  assert.equal(g.state.breakfast,-1)
  assert.equal(g.state.deepest,3968)
  assert.deepEqual(log.filter(e=>[6,11,12,13,14].includes(e.id)).map(e=>e.id),[11,12,14,11,12,6,11,13])
})
