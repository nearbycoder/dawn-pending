// A small live mix. The first user gesture unlocks an AudioContext. The game
// stays playable with captions if sound is blocked or the bank fails to load.
import {lines,effects} from '../audio/cues.js'

const beds = ['breakwater','inlet','cable','orrery','wind']
const url = name=>new URL('../audio/'+name+'.mp3',import.meta.url)
const clamp = n=>Math.max(0,Math.min(1,n))
function fade(ctx,node,value,time=.075){
  node.gain.setTargetAtTime(value,ctx.currentTime,time)
}
function stop(src){
  if(!src)return
  try{src.stop()}catch{}
}

// Used by the live foley mixer and the trailer's offline mix.
export function foley(s){
  switch(s.event){
    case 1:return ['open',.44,1.08]
    case 2:return ['open',.86,1+(s.ticks%8)*.009]
    case 3:return ['stow',.34,1.09]
    case 4:return ['tick',.23,1]
    case 5:return ['thud',.19+Math.min(.61,s.force/1480),.93+(s.ticks%6)*.02]
    case 6:return ['hook',.88,1]
    case 7:return ['tick',.5,1.28]
    case 8:return ['tick',.55,1+s.steps*.027]
    case 9:return ['hook',.85,1.35]
    case 10:return ['thud',.75,1.34]
    case 11:return ['crow',.74,1]
    case 12:return ['shut',.83,.87]
    case 13:return ['windup',.68,1.1]
    case 14:return ['splash',.67,1]
  }
}

export class Sound{
  constructor(settings){
    this.settings=settings
    this.requests={}
    this.pcm={}
    this.loading={}
    this.tracks={}
    this.playing=new Set()
    this.unavailable=false
    this.off=false
    this.duck=false
    this.lastY=0
    this.hadBreakfast=false
    this.lastStop=-100
    this.won=false
    this.lastTram=-100
    for(const name of ['voice','foley','breakwater'])this.get(name)
  }
  get(name){
    if(!this.requests[name]){
      this.requests[name]=fetch(url(name)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
    }
    return this.requests[name]
  }
  load(name){
    if(!this.ctx||name in this.pcm)return this.loading[name]
    this.pcm[name]=null
    return this.loading[name]=this.get(name).then(bytes=>bytes?this.ctx.decodeAudioData(bytes):null).then(buffer=>{
      if(!buffer)return
      this.pcm[name]=buffer
      if(beds.includes(name)){
        const src=this.ctx.createBufferSource(),bus=this.ctx.createGain()
        bus.gain.value=0
        src.buffer=buffer
        src.loop=true
        src.connect(bus).connect(name==='inlet'||name==='wind'?this.air:this.music)
        src.start()
        this.tracks[name]=bus
      }
      if(name==='sunrise'&&this.won)this.finale()
    }).catch(()=>{})
  }
  unlock(){
    if(this.unavailable)return
    if(!this.ctx){
      try{
        const Audio=window.AudioContext||window.webkitAudioContext
        this.ctx=new Audio({latencyHint:'interactive'})
        const context=this.ctx
        this.master=context.createGain()
        const guard=context.createDynamicsCompressor()
        guard.threshold.value=-6
        guard.knee.value=5
        guard.ratio.value=14
        guard.attack.value=.003
        guard.release.value=.22
        this.master.connect(guard).connect(context.destination)
        for(const name of ['speech','music','fx','air']){
          this[name]=context.createGain()
          this[name].connect(this.master)
        }
        this.adjust()
        for(const name of ['voice','foley','inlet','breakwater'])this.load(name)
      }catch{this.unavailable=true;return}
    }
    if(this.ctx.state!=='running'&&!this.off)this.ctx.resume().catch(()=>{})
  }
  adjust(){
    if(!this.ctx||!this.master)return
    const o=this.settings
    fade(this.ctx,this.master,o.muted?0:.86,.013)
    fade(this.ctx,this.speech,o.speech/100)
    fade(this.ctx,this.fx,.76*o.fx/100)
    fade(this.ctx,this.air,.66*o.air/100)
    fade(this.ctx,this.music,.81*o.music/100)
  }
  listen(on){
    if(!on){
      this.say(null)
      this.adjust()
      return
    }
    this.pause(false)
    if(!this.ctx)return
    fade(this.ctx,this.music,0,.1)
    fade(this.ctx,this.air,0,.1)
    fade(this.ctx,this.fx,0,.1)
  }
  pause(paused){
    this.off=paused
    if(paused)this.ctx?.suspend().catch(()=>{})
    else this.unlock()
  }
  play(name,bus,gain=1,rate=1,cut){
    if(!this.pcm[name]||this.off)return null
    const c=this.ctx,src=c.createBufferSource(),node=c.createGain()
    node.gain.value=gain
    src.buffer=this.pcm[name]
    src.connect(node).connect(bus)
    src.playbackRate.value=rate
    this.playing.add(src)
    src.onended=()=>{
      this.playing.delete(src)
      src.disconnect()
      node.disconnect()
    }
    if(cut)src.start(0,cut[0],cut[1])
    else src.start()
    return src
  }
  effect(name,gain,rate=1){
    return this.play('foley',this.fx,gain,rate,effects[name])
  }
  say(key){
    stop(this.narrator)
    this.narrator=key?this.play('voice',this.speech,1,1,lines[key]):null
  }
  finale(){
    if(!this.ending)this.ending=this.play('sunrise',this.music,.78)
  }
  reset(s){
    this.lastY=s.y
    this.hadBreakfast=!!s.bakery
    this.lastStop=-100
    this.lastTram=-100
    this.won=false
    this.duck=false
    for(const src of this.playing)stop(src)
    this.ending=null
    this.narrator=null
  }
  event(s){
    if(s.event===12)stop(this.crow)
    const cue=foley(s)
    if(cue){
      const src=this.effect(...cue)
      if(s.event===11)this.crow=src
    }
    if(s.event===13){
      this.won=true
      this.finale()
    }
  }
  mix(s,talking){
    if(!this.ctx||this.off)return
    const y=s.y,now=this.ctx.currentTime
    if(y>470)this.load('cable')
    if(y>1200)this.load('wind')
    if(y>1750)this.load('orrery')
    if(y>2620||s.won)this.load('sunrise')
    if(s.bakery===0&&this.hadBreakfast){
      this.effect('shut',.59,1)
    }
    this.hadBreakfast=!!s.bakery
    if(s.vy < -650 && y>180 && Math.floor(this.lastY/142)>Math.floor(y/142) && now-this.lastStop>.128){
      this.effect('shut',.15,1.15+clamp(y/4000)*.52)
      this.lastStop=now
    }
    if(this.lastY<1190&&y>=1190&&now-this.lastTram>29){
      this.effect('tram',.37)
      this.lastTram=now
    }
    this.lastY=y
    const lo=clamp((y-810)/650),hi=clamp((y-2240)/870)
    const falling=clamp((-s.vy-420)/650)
    const weight=s.won?0:(talking?.43:1)*(1-falling*.29)
    const values={
      breakwater:Math.sqrt(1-lo)*weight,
      cable:Math.sqrt(lo*(1-hi))*weight,
      orrery:Math.sqrt(hi)*weight,
      inlet:(1-clamp(y/1330))*.73,
      wind:s.won?0:clamp(y/2350)*.54+.84*falling,
    }
    for(const [key,bus] of Object.entries(this.tracks)){
      const target=values[key]
      if(bus.target===undefined||Math.abs(bus.target-target)>.016||target===0&&bus.target!==0){
        const time=key==='wind'?.15:talking||s.won?.19:.62
        fade(this.ctx,bus,target,time)
        bus.target=target
      }
    }
  }
}
