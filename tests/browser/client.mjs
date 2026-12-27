// In the test process only. Drive the actual player using input events and a
// controlled animation clock. Observe calls to the real Blood exports, never
// write Wasm memory, inject a save or invoke simulation entry points directly.
import {readFileSync,mkdirSync} from 'node:fs'
import {chromium,firefox,webkit} from 'playwright'
import {FIELDS} from '../../public/play/engine.js'

export const route=name=>JSON.parse(readFileSync(new URL('../replays/'+name+'.json',import.meta.url)))
export async function launch(name='chromium'){
  const type={chromium,webkit,firefox}[name]
  const channel=name==='chromium'?process.env.CHROME_CHANNEL:undefined
  const settings={headless:true}
  if(channel)settings.channel=channel
  if(name==='firefox'&&process.platform==='darwin'){
    // For machines with no existing Firefox profile. Keep the test in a
    // project-local home directory, separate from any desktop installation.
    const home=process.cwd()+'/.report/firefox'
    mkdirSync(home+'/Library/Application Support/Firefox',{recursive:true})
    settings.env={...process.env,CFFIXED_USER_HOME:home,MOZ_LEGACY_PROFILES:'1'}
  }
  return type.launch(settings)
}
function instrument({fields,pad,denied}){
  if(denied)Object.defineProperty(window,'localStorage',{get(){throw Error('Storage disabled by test')}})
  const key=window.observer={events:[],calls:0,audio:[],t:100,frame:0,mode:()=>document.body.dataset.mode}
  const pending=new Map()
  let seq=0,addr=0
  window.requestAnimationFrame=fn=>{pending.set(++seq,fn);return seq}
  window.cancelAnimationFrame=id=>pending.delete(id)
  key.one=n=>{
    key.t+=1000*n/120
    const queue=Array.from(pending.values())
    pending.clear()
    for(const fn of queue)fn(key.t)
    key.frame++
  }
  key.frames=(n,h=10)=>{
    if(!n)key.one(0)
    while(n>0){
      const ticks=Math.min(h,n)
      key.one(ticks)
      n-=ticks
    }
  }
  const instantiate=WebAssembly.instantiate
  WebAssembly.instantiate=async(...args)=>{
    const mod=await instantiate(...args)
    const api=mod.instance?.exports
    if(!api?.dawn_step)return mod
    key.peek=()=>{
      const values=new Float64Array(api.memory.buffer,addr,fields.length)
      return Object.fromEntries(fields.map((name,i)=>[name,values[i]]))
    }
    const exports={...api,
      dawn_reset:p=>{addr=p;return api.dawn_reset(p)},
      dawn_step:(p,d,e)=>{
        const ret=api.dawn_step(p,d,e)
        key.calls++
        const values=new Float64Array(api.memory.buffer,p,fields.length)
        if(values[fields.indexOf('event')])key.events.push(key.peek())
        return ret
      },
    }
    return {module:mod.module,instance:{exports}}
  }
  if(window.AudioBufferSourceNode){
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      key.audio.push({offset:args[1]??0,length:args[2]??this.buffer?.duration,loop:this.loop,tick:key.calls})
      return start.apply(this,args)
    }
  }
  if(pad){
    const controller={connected:true,index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
    key.down=(...buttons)=>{
      for(let i=0;i<controller.buttons.length;i++){
        const b=controller.buttons[i]
        b.pressed=buttons.includes(i)
        b.value=Number(b.pressed)
      }
    }
    key.stick=(x,y)=>{controller.axes[0]=x;controller.axes[1]=y}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[controller]})
  }
}

export async function client(browser,base,{input='keys',width=1280,height=720,denied=false,scale=1,smallMotion=false,version=''}={}){
  const touch=input==='touch',pad=input==='pad'
  const context=await browser.newContext({
    viewport:{width,height},deviceScaleFactor:scale,hasTouch:touch,
    reducedMotion:smallMotion?'reduce':'no-preference',
  })
  await context.addInitScript(instrument,{fields:FIELDS,pad,denied})
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const cdp=touch&&browser.browserType().name()==='chromium'?await context.newCDPSession(page):null
  const frames=(n=0,h=10)=>page.evaluate(([n,h])=>window.observer.frames(n,h),[n,h])
  const state=()=>page.evaluate(()=>({
    ...window.observer.peek(),calls:window.observer.calls,
    mode:document.body.dataset.mode,input:document.body.dataset.input,
  }))
  const center=async selector=>{
    const b=await page.locator(selector).boundingBox()
    if(!b)throw Error('Missing '+selector)
    return {x:b.x+b.width/2,y:b.y+b.height/2}
  }
  const click=async name=>{
    const sel=name.startsWith('#')?name:'[data-do="'+name+'"]:visible'
    await page.locator(sel).first().evaluate(el=>el.scrollIntoView({block:'center'}))
    const {x,y}=await center(sel)
    if(touch)await page.touchscreen.tap(x,y)
    else await page.mouse.click(x,y)
  }
  const down=buttons=>page.evaluate(b=>window.observer.down(...b),buttons)
  const press=async id=>{await down([id]);await frames();await down([]);await frames()}
  let previous=new Set(),touches=[],previousDir,previousHeld=false
  const reset=()=>{previous=new Set();touches=[];previousDir=undefined;previousHeld=false}
  const send=async (dir,held)=>{
    if(input==='keys'){
      const active=new Set([dir<0?'KeyA':dir>0?'KeyD':null,held?'Space':null].filter(Boolean))
      for(const k of previous)if(!active.has(k))await page.keyboard.up(k)
      for(const k of active)if(!previous.has(k))await page.keyboard.down(k)
      previous=active
    }else if(input==='mouse'){
      if(previousDir!==dir){
        const v=page.viewportSize()
        await page.mouse.move(Math.round(v.width*(.5+dir*.27)),v.height/2)
      }
      if(Boolean(held)!==previousHeld)await page.mouse[held?'down':'up']()
      previousDir=dir
      previousHeld=Boolean(held)
    }else if(touch){
      const next=[dir>0?'right':dir<0?'left':'',held?'rays':''].filter(Boolean)
      const end=touches.filter(k=>next.includes(k))
      const dispatch=async (type,selected)=>{
        const touchPoints=await Promise.all(selected.map(async name=>({
          ...await center('.hold[data-input="'+name+'"]'),
          id:['left','right','rays'].indexOf(name)+1,
        })))
        if(!cdp)throw Error('Two-finger playback requires Chromium CDP')
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      }
      if(end.length<touches.length)await dispatch('touchEnd',end)
      if(next.length>end.length)await dispatch('touchStart',next)
      touches=next
    }else if(pad){
      await down([dir<0?14:dir>0?15:null,held?0:null].filter(k=>k!==null))
    }
  }
  const run=async (commands,h=10)=>{
    for(const [n,d,f] of commands){
      await send(d,f)
      await frames(n,h)
    }
    return state()
  }
  const begin=async()=>{
    reset()
    if(pad)await press(0)
    else if(input==='keys')await page.keyboard.press('Enter')
    else await click('start')
    await frames()
  }
  const screenshot=async name=>{
    mkdirSync('.report',{recursive:true})
    await page.screenshot({path:'.report/'+name+'.png'})
  }
  const ready=async()=>{
    reset()
    await page.waitForFunction(()=>document.body?.dataset.mode==='title',null,{polling:35,timeout:15000})
    await page.evaluate(()=>document.fonts.ready)
    await frames()
  }
  await page.goto(base+'play/'+version,{waitUntil:'domcontentloaded'})
  try{await ready()}catch(e){throw Error(String(e)+' '+errors.join('\n')+' '+await page.locator('body').innerText())}
  return {context,page,frames,state,begin,ready,send,run,click,press,down,errors,screenshot,close:()=>context.close()}
}
