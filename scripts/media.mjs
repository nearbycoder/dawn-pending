// Optional offline production check. Requires ffprobe and ffmpeg.
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {readdirSync,readFileSync} from 'node:fs'
import {lines,effects} from '../public/audio/cues.js'
const probe=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-print_format','json','-show_streams','-show_format',file]))
const decode=file=>execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-f','null','-'])
for(const [name,width,height] of [['trailer',1920,1080],['trailer-small',1280,720]]){
  const file='public/'+name+'.mp4'
  const {streams,format}=probe(file)
  const video=streams.find(v=>v.codec_type==='video'),audio=streams.find(a=>a.codec_type==='audio')
  assert.equal(video.codec_name,'h264')
  assert.equal(video.pix_fmt,'yuv420p')
  assert.equal(video.width,width)
  assert.equal(video.height,height)
  assert.equal(video.r_frame_rate,'30/1')
  assert.equal(Number(video.nb_frames),1440)
  assert.ok(Math.abs(Number(format.duration)-48)<.05)
  assert.equal(audio.codec_name,'aac')
  assert.equal(audio.channels,2)
  assert.equal(audio.sample_rate,'48000')
  const bytes=readFileSync(file)
  assert.ok(bytes.indexOf('moov')>0&&bytes.indexOf('moov')<bytes.indexOf('mdat'),'faststart')
  decode(file)
  const level=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',file,'-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-'],{encoding:'utf8'})
  assert.equal(level.status,0)
  const loudness=Number(level.stderr.match(/I:\s+(-?[\d.]+) LUFS/)?.[1])
  const peak=Number(level.stderr.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1])
  assert.ok(loudness>=-18&&loudness<=-14&&peak<=-1)
  console.log(file,video.nb_frames+' frames, stereo AAC, faststart, '+loudness+' LUFS, '+peak+' dBTP')
}
for(const name of readdirSync('public/audio').filter(x=>x.endsWith('.mp3'))){
  const file='public/audio/'+name
  const {streams:[audio],format}=probe(file)
  assert.equal(audio.codec_name,'mp3')
  const length=Number(format.duration)
  assert.ok(length>1)
  if(name==='breakfast.mp3')assert.ok(Math.abs(length-lines.breakfast[1])<.09)
  if(name==='voice.mp3'||name==='foley.mp3'){
    const [start,duration]=Object.values(name==='voice.mp3'?lines:effects).at(-1)
    assert.ok(length>=start+duration&&length<start+duration+.4)
  }
  decode(file)
}
for(const file of ['production/invitation.flac','production/score.flac'])decode(file)
for(const name of readdirSync('public/media').filter(x=>x.endsWith('.jpg'))){
  const {streams:[img]}=probe('public/media/'+name)
  const size={'social.jpg':[1200,630],'cover.jpg':[1600,900]}[name]||[1920,1080]
  assert.deepEqual([img.width,img.height],size,name)
}
console.log('Game audio, film masters and press images verified.')
