import {sun,circle,star,line,glow,tau} from './play/art.js'

const $=id=>document.getElementById(id)
const prefersLess=matchMedia('(prefers-reduced-motion: reduce)')
const scenes=[
  ['market','The fish market','The little sun lights up the bakery by landing on its striped awning.'],
  ['lift','The cargo lift','The wheel walks its rays up a rack of brass teeth between the buildings.'],
  ['commute','The morning commute','A smooth rim rolls along the tram cable beneath a low bridge.'],
  ['orrery','The orrery','Eight rays catch the apricot light on the way up through the orrery.'],
  ['catch','The last catch','One upper ray holds the wheel on the lip of a narrow balcony.'],
  ['observatory','The sky socket','The eight rivets turn inside the grooved socket at the top of the city.'],
]
let current=0
const aside=$('aside'),quote=$('breakfast')
const icon=quote.querySelector('use')
const viewer=$('lightbox'),film=$('film'),video=film.querySelector('video')

function change(delta){
  current=(current+delta+scenes.length)%scenes.length
  const [file,place,alt]=scenes[current]
  const src='media/'+file+'.jpg'
  $('scene').src=src;$('scene').alt=alt
  $('slide').textContent=String(current+1).padStart(2,'0')+' / 06'
  $('district').textContent=place
  if(viewer.open){
    $('big').src=src
    $('big').alt=alt
    $('caption').textContent=place
  }
}
document.querySelectorAll('[data-slide]').forEach(b=>b.addEventListener('click',()=>change(Number(b.dataset.slide))))
for(const group of [viewer,document.querySelector('.gallery')]){
  group.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      change(e.key==='ArrowLeft'?-1:1)
    }
  })
}
const zoom=$('zoom')
function enlarge(){
  if(viewer.open)return
  zoom.focus({preventScroll:true})
  viewer.showModal()
  change(0)
}
// Consume only the tap that opened the dialog. A compatibility click at
// the same coordinates could otherwise hit its backdrop or a pager button.
zoom.addEventListener('touchend',e=>{
  if(viewer.open&&e.cancelable)e.preventDefault()
},{passive:false})
for(const el of [zoom,$('big')]){
  let press=null,ignoreClick=false
  el.addEventListener('pointerdown',e=>{
    press=null
    ignoreClick=true
    if(!e.isPrimary||e.button!==0)return
    press={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
    el.setPointerCapture(e.pointerId)
  })
  for(const type of ['pointercancel','lostpointercapture']){
    el.addEventListener(type,e=>{if(press?.id===e.pointerId)press=null})
  }
  function track(e){
    if(press?.id!==e.pointerId)return
    const dx=e.clientX-press.x,dy=e.clientY-press.y
    if(Math.hypot(dx,dy)>10)press.moved=true
    if(e.type==='pointermove')return
    const tap=!press.moved
    press=null
    if(Math.abs(dx)>45&&Math.abs(dy)<65&&Math.abs(dx)>Math.abs(dy)){
      change(dx<0?1:-1)
    }else if(tap&&el===zoom){
      // A fast swipe can suppress the next touch's compatibility click.
      if(e.pointerType==='touch')enlarge()
      else ignoreClick=false
    }
  }
  el.addEventListener('pointermove',track)
  el.addEventListener('pointerup',track)
  if(el===zoom)el.addEventListener('click',e=>{
    if(e.detail&&ignoreClick){e.preventDefault();return}
    enlarge()
  })
}
for(const dialog of [film,viewer]){
  dialog.querySelector('.dismiss').addEventListener('click',()=>dialog.close())
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return
    const rect=dialog.getBoundingClientRect()
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close()
  })
}
document.querySelectorAll('a.film-link').forEach(link=>link.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||typeof film.showModal!=='function')return
  e.preventDefault()
  aside.pause()
  film.showModal()
  video.play().catch(()=>{})
}))
film.addEventListener('close',()=>video.pause())
quote.addEventListener('click',()=>{
  if(!aside.paused){aside.pause();return}
  aside.currentTime=0
  aside.play().catch(()=>{})
})
for(const event of ['play','pause','ended']){
  aside.addEventListener(event,()=>{
    quote.classList.toggle('speaking',!aside.paused)
    icon.setAttribute('href','icons.svg#'+(aside.paused?'volume':'pause'))
    quote.setAttribute('aria-label','“You just undid breakfast.” The harbour light. '+(aside.paused?'Play':'Pause')+' voice line')
  })
}

const tabs=Array.from(document.querySelectorAll('[role=tab]'))
function select(item){
  for(const tab of tabs){
    const active=tab===item
    tab.setAttribute('aria-selected',String(active))
    tab.tabIndex=active?0:-1
    $(tab.getAttribute('aria-controls')).hidden=!active
  }
}
for(const [i,tab] of tabs.entries()){
  tab.addEventListener('click',()=>select(tab))
  tab.addEventListener('keydown',e=>{
    const dest={ArrowLeft:(i+3)%4,ArrowRight:(i+1)%4,Home:0,End:3}[e.key]
    if(dest==null)return
    e.preventDefault()
    select(tabs[dest]);tabs[dest].focus()
  })
}
if(matchMedia('(pointer:coarse)').matches)select(tabs[1])

const stars=document.querySelector('.sparkles')
for(const [i,[x,y,s]] of [[33,7,8],[46,20,5],[27,14,4],[54,11,8],[54,50,7],[82,11,12],[66,21,8],[76,41,7],[82,53,4],[58,27,5],[61,33,9],[42,43,7],[11,54,4],[85,3,5],[18,9,5],[67,45,6],[90,16,6]].entries()){
  const star=document.createElement('i')
  star.style.cssText='left:'+x+'%;top:'+y+'%;--s:'+s+'px;--lag:-'+(i*.76)+'s'
  stars.append(star)
}
const replies=['Five more minutes.','I’m up. I’m up.','Has the baker seen me yet?','Tell the gulls I’m coming.']
let nudge=0,expiry=0
const pendant=document.querySelector('.sunspot')
pendant.addEventListener('click',()=>{
  clearTimeout(expiry)
  pendant.classList.remove('lit')
  void pendant.offsetWidth
  pendant.classList.add('lit')
  $('whisper').textContent=replies[nudge++%replies.length]
  expiry=setTimeout(()=>{$('whisper').textContent='';pendant.classList.remove('lit')},3300)
})
const windowButton=$('knock')
windowButton.addEventListener('click',()=>{
  const open=windowButton.getAttribute('aria-pressed')==='false'
  windowButton.setAttribute('aria-pressed',String(open))
  windowButton.setAttribute('aria-label',open?'Close the window on the three-headed balloon dog':'Knock on the attic window')
  $('bark').textContent=open?'Six ears. Slept through every bell.':''
})

// A mechanical illustration, drawn by the same sun renderer as the game.
const diagram=$('diagram'),plate=$('wheel'),c=plate.getContext('2d')
let expanded=true,amount=1,angle=Math.PI/20,rotation=0,lastFrame=0,raf=0,visible=false
function dial(){
  c.setTransform(1,0,0,1,0,0)
  c.clearRect(0,0,980,980)
  c.translate(490,490);c.scale(8.14,8.14)
  const blue='#4682a279',brass='#e5bd748a'
  for(const r of [22,35,49,52])circle(c,0,0,r,null,r===49?brass:blue,.16)
  for(let i=0;i<96;i++){
    const big=i%12===0
    line(c,big?'#ffdb8b':brass,big?.3:.14,0,-49,0,big?-55:-50.7)
    if(big){line(c,blue,.16,0,-21,0,-49);star(c,0,-55,1.7,'#f5c77c')}
    c.rotate(tau/96)
  }
  for(let i=0;i<8;i++){
    c.rotate(tau/8)
    const x=6,z=32
    line(c,blue,.16,-x,-z,x,-z)
    circle(c,x,-z,.37,'#a0bbb7')
  }
  glow(c,0,0,31,'#44372280')
  sun(c,{x:0,y:0,angle,extension:amount,shot:0,vy:0,vx:0},rotation,{rim:18,reach:48})
}
function animate(t){
  raf=0
  const delta=lastFrame?Math.min(.06,(t-lastFrame)/1000):0
  if(delta>.032||!lastFrame||prefersLess.matches){
    lastFrame=t
    if(!prefersLess.matches){
      amount+=(Number(expanded)-amount)*(1-Math.exp(-delta*15))
      angle+=delta*.145
      rotation+=delta
    }else amount=Number(expanded)
    dial()
  }
  if(visible&&!prefersLess.matches)raf=requestAnimationFrame(animate)
}
function schedule(){
  if(raf)cancelAnimationFrame(raf)
  lastFrame=0
  animate(performance.now())
}
diagram.addEventListener('click',()=>{
  expanded=!expanded
  diagram.setAttribute('aria-pressed',String(expanded))
  $('dial-state').textContent=expanded?'Tap the wheel to retract its rays.':'Tap the wheel to extend its rays.'
  schedule()
})
prefersLess.addEventListener('change',schedule)
new IntersectionObserver(([change])=>{visible=change.isIntersecting;schedule()}).observe(plate)
