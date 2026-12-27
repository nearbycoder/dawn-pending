// Namespaced, origin-local storage only. A sandboxed frame or a privacy
// setting can deny even the localStorage getter. Keep that run in memory.
const slot='dawn-pending/1'
const natural=n=>Number.isSafeInteger(n)&&n>=0?n:0
export class Journal{
  constructor(){
    this.available=true
    let data={}
    let raw
    try{raw=localStorage.getItem(slot)}catch{this.available=false}
    if(raw){try{data=JSON.parse(raw)||{}}catch{ /* A corrupt save shouldn't prevent the next one. */ }}
    this.run=data.run
    this.attempts=natural(data.attempts)
    this.wins=natural(data.wins)
    this.served=natural(data.served)
    this.fastest=natural(data.fastest)
    this.deepest=natural(data.deepest)
    this.options={
      muted:false,speech:100,music:73,fx:78,air:63,captions:true,
      reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,
      hints:true,buttons:false,timer:false,
    }
    for(const [k,v] of Object.entries(this.options)){
      const x=data.options?.[k]
      if(typeof x!==typeof v)continue
      if(typeof v==='boolean'||Number.isInteger(x)&&x>=0&&x<=100)this.options[k]=x
    }
  }
  restore(game){
    if(!game.restore(this.run?.wheel)){this.run=null;return false}
    return true
  }
  write(){
    if(!this.available)return
    try{localStorage.setItem(slot,JSON.stringify(this))}catch{this.available=false}
  }
  save(game,story){
    if(game.state.won)return
    this.deepest=Math.max(this.deepest,Math.round(game.state.deepest))
    this.run={wheel:game.snapshot(),lines:story.save()}
    this.write()
  }
  morning(s){
    this.run=null
    this.wins++
    const record=!this.fastest||s.ticks<this.fastest
    if(record)this.fastest=s.ticks
    if(s.breakfast===1)this.served++
    this.deepest=Math.max(this.deepest,Math.round(s.deepest))
    this.write()
    return record
  }
}
export function time(ticks,precise=false){
  const n=Math.floor(ticks/120)
  const pad=k=>String(k).padStart(2,'0')
  return pad(Math.floor(n/60))+':'+pad(n%60)+(precise?'.'+String(Math.floor((ticks%120)*1000/120)).padStart(3,'0'):'')
}
export function metres(alt){return Math.min(390,Math.max(0,Math.round((alt-18)*390/3899)))+' m'}
export const depth=drop=>(Math.round(drop)/10).toFixed(1).replace(/\.0$/,'')+' m'
export const wards=['Fish Market','Cargo Lift','Tram Bridge','Bell Street','The Orrery','Observatory']
