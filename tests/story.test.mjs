import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openGame} from '../public/play/engine.js'
import {chapters,Story} from '../public/play/story.js'
import {lines,effects} from '../public/audio/cues.js'

const bytes=readFileSync(new URL('../public/play/dawn.wasm',import.meta.url))
const route=name=>JSON.parse(readFileSync(new URL('replays/'+name+'.json',import.meta.url)))
const coda=chapters.at(-1)[1]
async function session(controls,clears=0,unavailable=false){
  const game=await openGame(bytes),s=game.state
  const said=[]
  let tick=0,end=-1
  const story=new Story({pcm:{voice:!unavailable},unavailable,say:key=>{
    assert.ok(key&&Object.hasOwn(lines,key),'a lock should never cut a line short')
    assert.ok(tick>=end,'no overlapping speech')
    end=tick+Math.floor(lines[key][1]*120)
    said.push(key)
  }})
  story.reset(s,null,clears+1,clears)
  for(const [duration,direction,held] of controls){
    for(let i=0;i<duration;i++){
      tick++
      game.step(direction,held)
      story.event(s)
      if(s.won){
        const caption=story.caption
        story.end()
        assert.equal(story.caption,caption)
        break
      }
      if(tick%2===0)story.advance(s,1/60)
      if(tick<end)assert.equal(story.caption,lines[said.at(-1)][2])
    }
  }
  if(s.won){
    for(let i=0;i<1800&&!story.finished;i++){
      tick+=2
      story.advance(s,1/60)
    }
    assert.ok(story.finished)
    assert.equal(story.caption,'')
  }
  return {said,story}
}
test('the light finishes her thought before the ending, even with no audio device',async()=>{
  const normal=await session(route('sunrise'))
  const captions=await session(route('sunrise'),0,true)
  assert.deepEqual(normal.said,captions.said)
  assert.deepEqual(normal.said.slice(-5),coda)
  assert.deepEqual(normal.said.slice(0,3),['sky','lamp','cup'])
  assert.ok(normal.said.includes('out'))
})
test('breakfast comes undone once, and a clean replay has a secret last line',async()=>{
  const losses=await session(route('shutters'))
  assert.equal(losses.said.filter(k=>k==='breakfast').length,1)
  assert.ok(losses.said.includes('rooster'))
  assert.equal(new Set(losses.said).size,losses.said.length)
  assert.deepEqual(losses.said.slice(-5),coda)
  const bonus=await session(route('winding'),1)
  assert.equal(bonus.said[0],'regular')
  assert.deepEqual(bonus.said.slice(-6),[...coda,'hot'])
})
test('cue sheets leave silence between edits and give every line a caption',()=>{
  for(const [kind,sheet] of Object.entries({lines,effects})){
    let end=-1
    for(const [offset,duration,text] of Object.values(sheet)){
      assert.ok(offset-end>.24&&duration>0)
      if(kind==='lines')assert.ok(text.trim())
      end=offset+duration
    }
  }
})
