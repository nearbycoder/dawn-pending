import {lines} from '../audio/cues.js'

// Information, incidental remarks and the light's story share one voice.
// Short-lived observations expire if the moment to say them has passed.
export const chapters=[
  ['At the breakwater',['sky','lamp','cup']],
  ['The second cup',['second','woman','wave','oil']],
  ['In the fog',['fog','oven','boats','thanks']],
  ['Above the city',['high','out','miss','go']],
  ['Morning',['view','steps','brought','gold','knew']],
]
const chapterTime=[0,7,29,49]
const gates=[0,312,1090,2480]
const incidentals=['breakfast','butter','minutes','roof','gulls','missed']

export class Story{
  constructor(sound){this.sound=sound}
  reset(s,saved,attempts,clears){
    this.seen=new Set((Array.isArray(saved)?saved:[]).filter(k=>Object.hasOwn(lines,k)))
    this.waiting=[]
    this.falls=s.falls
    this.catches=s.catches
    this.bakery=s.bakery
    this.until=0
    this.talkAt=s.ticks/120+.32
    this.playing=''
    this.clock=s.ticks/120
    this.lastNote=-30
    this.finished=false
    this.finalBeat=0
    this.contextActive=false
    this.attempts=attempts
    this.clears=clears
    if(!saved&&attempts>1){
      this.seen.add('sky')
      if(clears)this.note('regular',4,7)
      else if(attempts%2===0)this.note('again',4,7)
      else this.note('rays',4,7)
    }
  }
  save(){return Array.from(this.seen)}
  note(key,ttl=6,priority=2){
    if(this.seen.has(key)||this.playing===key||this.waiting.some(v=>v.key===key))return
    this.waiting.push({key,until:this.clock+ttl,priority})
    this.waiting.sort((a,b)=>b.priority-a.priority)
  }
  event(s){
    this.clock=s.ticks/120
    if(this.bakery&&!s.bakery){
      this.note(incidentals.find(k=>!this.seen.has(k)&&k!==this.playing)||'gulls',6,6)
    }
    this.bakery=s.bakery
    if(s.event===12)this.note('rooster',5,5)
    if(s.catches>this.catches)this.note('catch',6,7)
    if(s.event===10||s.falls>this.falls&&s.last_drop>550)this.note('roof',4,4)
    if(s.launches>2&&s.high<410&&s.ticks>1600)this.note('rivets',5,2)
    if(s.launches>5&&s.high<400&&s.ticks>3100)this.note('gulls',5,3)
    if(s.y>413&&s.y<563&&s.x>500&&!s.rack&&this.clock>14)this.note('rack',5,3)
    if(s.ground===11)this.note('bridge',5,3)
    if(s.vy<-830&&s.peak_ward>1)this.note('wire',3,1)
    this.catches=s.catches
    this.falls=s.falls
  }
  end(){
    this.waiting=[]
    // A quick lock may arrive halfway through the confession. Carry the
    // current sentence (and its caption) across the change of clock.
    this.until=Math.max(0,this.until-this.clock)
    this.talkAt=1.75
    this.clock=0
  }
  speak(key){
    this.playing=key
    const duration=lines[key][1]
    this.until=this.clock+duration
    this.sound.say(key)
  }
  stop(){
    this.sound.say(null)
    this.playing=''
  }
  get caption(){return this.playing?lines[this.playing][2]:''}
  advance(s,dt){
    if(s.won)this.clock+=dt
    else this.clock=s.ticks/120
    const now=this.clock
    if(this.playing){
      if(now<this.until)return
      this.seen.add(this.playing)
      const first=this.playing==='sky'
      const last=this.playing==='knew'||this.playing==='hot'
      const pause=this.contextActive?2.45:this.playing==='lamp'?1.24:2.03
      this.playing=''
      this.talkAt=s.won?Math.max(1.75,now+(last?1.25:.66)):now+(first?.72:pause)
      this.contextActive=false
    }
    if(now<this.talkAt)return
    if(s.won){
      const coda=chapters.at(-1)[1]
      if(this.clears&&s.breakfast===1&&this.finalBeat===coda.length){
        this.finalBeat++
        this.speak('hot')
        return
      }
      if(this.finalBeat>=coda.length){this.finished=true;return}
      this.speak(coda[this.finalBeat++])
      return
    }
    // Allow initial browser decoding without delaying the physics.
    if(!this.sound.pcm.voice && !this.sound.unavailable && now<2.4)return
    this.waiting=this.waiting.filter(item=>item.until>now&&!this.seen.has(item.key))
    if(!this.seen.has('sky')){this.speak('sky');return}
    const next=this.waiting[0]
    if(next&&(now-this.lastNote>(next.priority>=5?5.5:17))){
      this.waiting.shift()
      this.contextActive=true
      this.lastNote=now
      this.speak(next.key)
      return
    }
    if(s.socket||s.vy<-810)return
    // A fast climb prioritises the confession. The complete log opens with
    // the first sunrise so a fast player can hear even the quieter scenes.
    const order=s.high>3190?[3,0,1,2]:[0,1,2,3]
    for(const i of order){
      if(s.high<gates[i]||now<chapterTime[i]&&!(i===3&&s.high>3190))continue
      const keys=chapters[i][1]
      const key=keys.find(k=>!this.seen.has(k))
      if(!key)continue
      if(key==='cup'&&!s.bakery)continue
      if(key==='second'&&!this.seen.has('cup'))continue
      if(key==='high'&&s.y<2340)continue
      if(key==='out'&&s.y<2810)continue
      if(key==='miss'&&s.y<3080)continue
      if(key==='go'&&s.y<3260)continue
      if(this.clears&&now-this.lastNote<10)continue
      this.speak(key)
      return
    }
  }
}
