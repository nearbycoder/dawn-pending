import {buildLegend} from './controls.js'
import {wards,metres,depth,time} from './journal.js'

const $=id=>document.getElementById(id)
const label=(el,text)=>{if(el.textContent!==text)el.textContent=text}
const show=(el,on)=>{if(el.hasAttribute('hidden')===!!on)el.toggleAttribute('hidden',!on)}

export function advice(s,input){
  const action=({keys:'Space',pad:'A / ×',mouse:'Click',touch:'Tap the sun'})[input]
  const roll=({keys:'A / D',pad:'Left stick',mouse:'Point left or right',touch:'Hold an arrow'})[input]
  const open=input==='keys'?'Press Space':input==='pad'?'Press A / ×':action
  if(s.socket)return s.aligned?open+' to lock the sunrise.':roll+' to line up the eight rays.'
  if(s.hook>=0)return 'Keep holding the rays. Turn '+(s.side>0?'right':'left')+' to swing up.'
  if(s.rack)return 'Hold left and keep the rays out.'
  if(s.vy<-820&&s.y>590&&s.catches===0&&s.misses)return 'Extend just below a ledge to hook its lip.'
  if(s.ground===0)return 'Roll clear of the pier, then kick off the water.'
  if(s.ground<0)return ''
  if(s.ground===1){
    if(s.launches===0)return s.ticks>60?open+' to kick off the pier.':''
    if(s.high<295&&s.ticks<4800)return 'Let go of the rays. Roll right and kick near the edge.'
    return ''
  }
  if(s.ground===2&&s.high<380)return roll+' to roll. Kick off the right edge.'
  if(s.ground===3||s.ground===4)return s.x<808?'Roll under the stall to the right.':'Roll left and kick back onto the slope.'
  if(s.ground===5&&s.peak_ward<2)return 'Hold left and extend beside the rack.'
  if(s.ground===7&&s.peak_ward<2)return 'Retract. Roll left and kick for the balcony.'
  if(s.ground===10&&s.peak_ward<3)return 'Kick left of the bridge. Tuck in for the cable.'
  if(s.ground===11&&s.peak_ward<3)return s.x<779?'Roll right with the rays in.':'Kick back left above the bridge.'
  if(s.ground===19&&s.peak_ward<4)return 'The next roof is just right of centre.'
  if(s.ground===29||s.ground===31)return 'Rays in. Roll briskly into the socket.'
  if(s.extension>0&&s.held_ticks>240&&s.y<1260)return 'Release to roll. Extend again to kick.'
  return ''
}

export class Hud{
  constructor(){
    this.caption=$('caption')
    this.sentence=this.caption.querySelector('span')
    this.prompt=$('prompt')
    this.toast=$('toast')
    this.timer=$('clock')
    this.cup=$('cup')
    this.arc=$('arc')
    this.alt=$('altitude')
    this.ward=$('ward')
    this.notice=''
    this.until=-1
    this.hint=''
    this.changed=false
  }
  legend(input){
    $('legend').innerHTML=buildLegend(input)
    this.keys=Array.from(document.querySelectorAll('.hold,[data-control]'))
    document.querySelectorAll('#bindings>div').forEach(el=>el.classList.toggle('active',el.dataset.for===input))
  }
  reset(s){
    this.falls=s.falls;this.catches=s.catches
    this.next=-1;this.until=-1;this.tooltip=''
    this.lastPercent=-1
    this.say('')
  }
  say(text){
    label(this.sentence,text)
    show(this.caption,text)
  }
  note(text,tick,seconds=2){
    this.notice=text
    this.until=tick+seconds*120
  }
  event(s){
    if(s.event===12)this.note('The grooves slipped.',s.ticks,1.6)
    else if(s.catches>this.catches)this.note(s.event===9?'Cable catch':'Hooked!',s.ticks,1.4)
    else if(s.falls>this.falls&&s.last_drop>500)this.note(depth(s.last_drop)+' fall',s.ticks,2.4)
    else if(s.event===10)this.note('Mind the ceiling.',s.ticks,1.4)
    this.falls=s.falls
    this.catches=s.catches
  }
  draw(s,options,controls,latch){
    const {turn,rays}=controls.read(false)
    const status={left:turn<0,right:turn>0,rays,rest:turn===0}
    for(const el of this.keys)el.classList.toggle('on',status[el.dataset.control||el.dataset.input])
    label(this.ward,wards[s.ward])
    label(this.alt,metres(s.y))
    show(this.cup,s.breakfast===1)
    show(this.timer,options.timer)
    if(options.timer)label(this.timer,time(s.ticks))
    const pct=Math.min(100,Math.max(0,Math.round((s.y-18)/38.99)))
    if(pct!==this.lastPercent){
      this.lastPercent=pct
      this.arc.setAttribute('stroke-dashoffset',100-pct)
    }
    const hint=latch?'Hold the rays to resume your grip.':options.hints||s.socket?advice(s,controls.input):''
    // Linger briefly after take-off so the player can finish reading.
    if(hint||s.ticks>this.next||s.vy<-720){
      this.tooltip=hint
      this.next=hint?s.ticks+44:0
    }
    label(this.prompt,this.tooltip)
    show(this.prompt,this.tooltip)
    this.prompt.classList.toggle('ready',!!(s.socket&&s.aligned))
    const showNotice=s.ticks<this.until&&options.hints&&(!this.tooltip||s.hook>=0)
    if(showNotice)label(this.toast,this.notice)
    show(this.toast,showNotice)
  }
}
