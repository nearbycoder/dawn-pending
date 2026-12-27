import {openGame} from './engine.js'
import {pictures,Scene} from './scene.js'
import {Journal,metres,depth,time,wards} from './journal.js'
import {Sound} from './sound.js'
import {Story,chapters} from './story.js'
import {lines} from '../audio/cues.js'
import {Controls} from './controls.js'
import {Hud} from './hud.js'

const $=id=>document.getElementById(id)
const button=name=>document.querySelector('[data-do="'+name+'"]')
const canvas=$('city')
const page=document.documentElement
const journal=new Journal()
const options=journal.options
const sound=new Sound(options)
const story=new Story(sound)
const hud=new Hud()
let game,scene,s,controls,mode='loading'
let last=0,lag=0,lastSave=0,retry=0,grip=false,playing=false,titleFrame=0
let stack=[]
const setIcon=(target,name,aria,title=aria)=>{
  const b=button(target)
  b.querySelector('use').setAttribute('href','../icons.svg#'+name)
  b.setAttribute('aria-label',aria)
  b.title=title
}
function fullscreen(){
  const full=!!(document.fullscreenElement||document.webkitFullscreenElement)
  const possible=(document.fullscreenEnabled&&page.requestFullscreen)||(document.webkitFullscreenEnabled&&page.webkitRequestFullscreen)
  button('fullscreen').hidden=!possible
  const label=full?'Exit full screen':'Full screen'
  setIcon('fullscreen',full?'exit':'full',label,label+' (F)')
}
function adjust(){
  const mute=options.muted?'Unmute sound':'Mute sound'
  setIcon('mute',options.muted?'mute':'volume',mute,mute+' (M)')
  document.body.classList.toggle('reduce',options.reduced)
  document.body.classList.toggle('pad',options.buttons)
  if(scene){
    scene.docked=controls.input==='touch'||options.buttons
    scene.motion=!options.reduced
    scene.aim=options.hints
  }
  for(const el of $('settings').querySelectorAll('input')){
    if(el.type==='checkbox')el.checked=options[el.name]
    else{
      el.value=options[el.name]
      el.nextElementSibling.textContent=el.value
    }
  }
  sound.adjust()
}
function score(root,rows){
  $(root).replaceChildren(...rows.map(([name,value])=>{
    const wrap=document.createElement('div')
    const dt=document.createElement('dt'),dd=document.createElement('dd')
    dt.textContent=name;dd.textContent=value
    wrap.append(dt,dd)
    return wrap
  }))
}
let reading=null

function quiet(){
  if(!reading)return
  reading.button.textContent='Listen'
  reading.button.setAttribute('aria-pressed','false')
  reading=null
  $('chapters').querySelector('.reading')?.classList.remove('reading')
  sound.listen(false)
  sound.pause(true)
}
async function readAloud(button,keys){
  const same=reading?.button===button
  quiet()
  if(same)return
  const chapter=reading={button,position:0}
  button.setAttribute('aria-pressed','true')
  button.textContent='Stop'
  sound.listen(true)
  await sound.load('voice')
  if(reading!==chapter)return
  if(!sound.pcm.voice){
    quiet()
    button.textContent='Unavailable'
    return
  }
  const next=()=>{
    if(reading!==chapter)return
    const key=keys[chapter.position++]
    if(!key){quiet();return}
    $('chapters').querySelector('.reading')?.classList.remove('reading')
    const sentence=$('line-'+key)
    sentence.classList.add('reading')
    sentence.scrollIntoView({block:'nearest',behavior:options.reduced?'instant':'smooth'})
    sound.say(key)
    sound.narrator?.addEventListener('ended',next,{once:true})
  }
  next()
}
function log(){
  $('chapters').replaceChildren(...chapters.flatMap(([head,keys])=>{
    const title=document.createElement('h3')
    title.textContent=head
    const listen=document.createElement('button')
    listen.type='button'
    listen.className='textbtn'
    listen.textContent='Listen'
    listen.setAttribute('aria-label','Listen to '+head)
    listen.setAttribute('aria-pressed','false')
    listen.addEventListener('click',()=>readAloud(listen,keys))
    title.append(listen)
    return [title,...keys.map(k=>{
      const line=document.createElement('p')
      line.id='line-'+k
      line.textContent=lines[k][2]
      return line
    })]
  }))
}
function save(){
  if(playing&&!s.won){
    journal.save(game,story)
    lastSave=s.ticks
  }
}
function note(){
  const can=journal.available
  for(const el of document.querySelectorAll('.save-note')){
    el.textContent=can?(journal.run?'Saved on this device':''):'Storage unavailable. This climb lasts until you close the page.'
  }
}
function show(next){
  quiet()
  mode=next
  document.body.dataset.mode=mode
  for(const el of document.querySelectorAll('.layer'))el.hidden=el.id!==mode
  $('climb').hidden=mode!=='play'
  $('toolbar').hidden=!['play','title','finale'].includes(mode)
  button('pause').hidden=mode!=='play'
  hud.say('')
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
  controls.clear()
  $('again-hold').hidden=true
  retry=0
  if(mode==='title'){
    if(s.won){game.reset();scene.reset()}
    $('start-label').textContent=journal.run?'Continue · '+metres(s.y):'Begin the climb'
    button('records').hidden=!journal.wins
    note()
    stack=[]
    scene.draw(0)
  }
  if(mode==='play'){
    stack=[]
    grip=!!(s.hook>=0||s.rack)&&!!s.held
    canvas.focus({preventScroll:true})
    hud.draw(s,options,controls,grip)
    lag=0
    last=0
    scene.draw(0)
  }
  if(mode==='pause'){
    save()
    $('pause-ward').textContent=wards[s.ward]+' · '+metres(s.y)
    $('pause-stat').textContent=time(s.ticks)+'  ·  Best height '+metres(s.high)+'  ·  '+s.catches+' '+(s.catches===1?'catch':'catches')
    note()
  }
  if(mode==='log'){
    for(const b of $('chapters').querySelectorAll('button'))b.hidden=options.muted||!options.speech
  }
  if(mode==='records'){
    score('records-list',[
      ['Fastest sunrise',time(journal.fastest,true)],['Deepest fall survived',depth(journal.deepest)],
      ['Mornings',journal.wins],['Breakfasts saved',journal.served],
    ])
  }
  const panel=$(mode)
  const scroll=panel?.querySelector('.scroll')
  if(scroll)scroll.scrollTop=0
  if(mode!=='play'&&mode!=='finale'){
    const first=panel?.querySelector('button:not([hidden]),input,.scroll[tabindex]')
    if(first&&(mode!=='title'||document.body.classList.contains('nav')))first.focus({preventScroll:true})
  }
  if(!['play','finale','results'].includes(next))sound.pause(true)
  else sound.pause(false)
}
function start(fresh){
  const restore=!fresh&&journal.run
  if(!restore){
    game.reset()
    journal.attempts++
    journal.run=null
  }
  playing=true
  story.reset(s,restore?.lines,journal.attempts,journal.wins)
  scene.reset()
  sound.reset(s)
  hud.reset(s)
  save()
  show('play')
}
function sunrise(){
  playing=false
  const record=journal.morning(s)
  score('numbers',[
    ['Sunrise',time(s.ticks,true)],['Deepest fall',depth(s.deepest)],['Catches',s.catches],
  ])
  $('result-note').textContent=journal.wins===1?'For the first time in forty years, she sees the city by daylight.':record?'A new fastest sunrise.':'There’s a place by the window for you.'
  $('badge').hidden=s.breakfast!==1
  story.end()
  show('finale')
  // Decode the final illustration while the last sparks settle.
  const image=new Image()
  image.src=new URL('../media/morning.webp',import.meta.url).href
}
function action(which){
  if(mode==='loading'){
    if(which==='reload')location.reload()
    return
  }
  switch(which){
    case 'gesture':
      if(mode==='play'||mode==='finale')sound.unlock()
      break
    case 'input':
      scene.docked=controls.input==='touch'||options.buttons
      hud.legend(controls.input)
      break
    case 'mute':
      options.muted=!options.muted
      if(!options.muted&&['play','finale','results'].includes(mode))sound.unlock()
      if(mode==='log'){quiet();for(const b of $('chapters').querySelectorAll('button'))b.hidden=options.muted||!options.speech}
      adjust()
      journal.write()
      break
    case 'fullscreen':{
      const full=document.fullscreenElement||document.webkitFullscreenElement
      if(button('fullscreen').hidden)break
      const op=full?(document.exitFullscreen||document.webkitExitFullscreen).call(document):(page.requestFullscreen||page.webkitRequestFullscreen).call(page)
      op?.catch(()=>{button('fullscreen').hidden=true})
      break
    }
    case 'start':start(false);break
    case 'new':start(true);break
    case 'resume':show('play');break
    case 'title':save();show('title');break
    case 'pause':
      if(mode==='play')show('pause')
      break
    case 'skip':
      story.stop()
      show('results')
      break
    case 'help':case 'records':case 'settings':case 'restart':case 'log':
      stack.push(mode)
      show(which)
      break
    case 'back':
      show(stack.pop()||'title')
      break
    case 'escape':
      if(mode==='play')action('pause')
      else if(mode==='pause')action('resume')
      else if(mode==='finale')action('skip')
      else if(mode==='results')action('title')
      else if(mode!=='title')action('back')
      break
  }
}
function tick(){
  const input=controls.read()
  if(grip){
    if(!input.rays)return
    grip=false
  }
  game.step(input.turn,input.rays)
  if(s.event){
    sound.event(s)
    scene.event(s)
    hud.event(s)
  }
  story.event(s)
  if(s.won)sunrise()
  else if(s.ticks-lastSave>=120)save()
}
function animate(now){
  const dt=last?Math.min(.1,Math.max(0,(now-last)/1000)):0
  last=now
  controls.poll(now)
  if(mode==='play'){
    // Poll once per visual frame. Every simulation step has the exact same
    // length at 30/60/120/144 Hz. Pauses never accrue time or catch-up input.
    if(controls.read(false).retry){
      retry+=dt
      $('again-hold').hidden=retry<.12
      $('again-hold').style.setProperty('--held',Math.min(100,retry*125)+'%')
      if(retry>=.8)start(true)
    }else if(retry){retry=0;$('again-hold').hidden=true}
    lag+=dt
    while(lag+1e-10>=game.rules.dt&&mode==='play'){
      lag-=game.rules.dt
      tick()
    }
    if(mode==='play')hud.draw(s,options,controls,grip)
  }
  if((mode==='play'||mode==='finale')&&!document.hidden){
    scene.draw(dt)
    story.advance(s,dt)
    sound.mix(s,!!story.playing)
    hud.say(options.captions?story.caption:'')
    if(story.finished&&mode==='finale')show('results')
  }else if(mode==='title'&&!options.reduced&&now-titleFrame>42){
    scene.draw(Math.min((now-titleFrame)/1000,.05))
    titleFrame=now
  }
  requestAnimationFrame(animate)
}
function resize(){
  if(!scene)return
  scene.resize()
  scene.draw(0)
}
function pauseAway(){
  if(mode==='play')action('pause')
  if(controls)controls.clear()
}
function bind(){
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-do]')
    if(el)action(el.dataset.do)
  })
  $('settings').addEventListener('input',e=>{
    const el=e.target
    if(el.name in options){
      options[el.name]=el.type==='checkbox'?el.checked:Number(el.value)
      adjust();journal.write()
    }
  })
  window.addEventListener('resize',resize)
  new ResizeObserver(resize).observe(canvas)
  for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,()=>{fullscreen();resize()})
  window.addEventListener('blur',pauseAway)
  window.addEventListener('pagehide',pauseAway)
  document.addEventListener('visibilitychange',()=>{
    last=0
    if(document.hidden){
      pauseAway()
      quiet()
      sound.pause(true)
    }else if(mode==='finale'||mode==='results')sound.pause(false)
  })
  if(self!==top)document.querySelector('.site').hidden=true
}
async function boot(){
  bind()
  const [instance,images]=await Promise.all([openGame(),pictures()])
  game=instance;s=game.state
  journal.restore(game)
  scene=new Scene(canvas,game,images)
  controls=new Controls(action,()=>mode)
  hud.legend(controls.input)
  log();adjust();fullscreen()
  show('title')
  requestAnimationFrame(animate)
}
boot().catch(error=>{
  console.error('Could not load Dawn Pending.',error)
  $('status').textContent='The city couldn’t load. Check your connection and try again.'
  button('reload').hidden=false
})
