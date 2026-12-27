import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const file=path=>readFileSync(new URL('../public/'+path,import.meta.url),'utf8')
const seconds=t=>t.split(':').reduce((total,part)=>total*60+Number(part),0)
const [header,...entries]=file('trailer.en.vtt').trim().split(/\r?\n\r?\n/)
const cues=entries.map(block=>{
  const [range,...lines]=block.split(/\r?\n/)
  const [start,end]=range.split(' --> ').map(seconds)
  return {range,start,end,lines,text:lines.join(' ')}
})

test('19 English cues fit the film, with two lines at most and under 20 characters per second',()=>{
  assert.equal(header,'WEBVTT')
  assert.equal(cues.length,19)
  let last=0
  for(const {range,start,end,lines,text} of cues){
    assert.ok(start>=last&&end>start&&end<=48,range)
    assert.ok(lines.length<=2&&lines.every(s=>s.length>0&&[...s].length<=42),text)
    const cps=[...text].length/(end-start)
    assert.ok(cps<20,range+' · '+text+' · '+cps.toFixed(2)+' characters/s')
    last=end
  }
})

test('spoken captions match the descriptive transcript, including the interrupted sentence',()=>{
  const captions=cues.filter(c=>!c.text.startsWith('[')).map(c=>c.text.replace(/^Harbour light: /,'')).join(' ')
  const transcript=[...file('trailer/index.html').matchAll(/<q>([^<]+)<\/q>/g)].map(m=>m[1]).join(' ')
  assert.equal(captions,transcript)
  assert.equal(cues.find(c=>c.start<=24.2&&c.end>24.2).text,'…goes back to bed.')
})
