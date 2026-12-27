const keys=new Map(Object.entries({
  ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right',Space:'rays',KeyR:'retry',
}))
const empty=()=>({left:false,right:false,rays:false,retry:false})
const focusable='button:not([disabled]),input,a[href],[tabindex="0"]'

export class Controls{
  constructor(action,mode){
    this.action=action
    this.mode=mode
    this.input=matchMedia('(pointer:coarse)').matches?'touch':'keys'
    this.ids=new Map()
    this.down=new Set()
    this.pad=empty()
    this.mouse=0
    this.latched=false
    this.ignoreA=true
    this.previous={}
    this.repeatAt=0
    this.connected=null
    this.bind()
  }
  choose(input){
    if(input===this.input)return
    if(input!=='mouse')this.mouse=0
    this.input=input
    document.body.dataset.input=input
    this.action('input')
  }
  clear(){
    this.ids.clear()
    this.down.clear()
    this.latched=false
    this.pad=empty()
    this.mouse=0
    this.ignoreA=true
  }
  read(consume=true){
    let left=this.pad.left||this.mouse<0,right=this.pad.right||this.mouse>0,rays=this.pad.rays||this.latched,retry=this.pad.retry
    for(const code of this.down){
      const k=keys.get(code)
      if(k==='left')left=true
      if(k==='right')right=true
      if(k==='rays')rays=true
      if(k==='retry')retry=true
    }
    for(const k of this.ids.values()){
      if(k==='left')left=true
      if(k==='right')right=true
      if(k==='rays')rays=true
    }
    if(consume)this.latched=false
    return {turn:Number(right)-Number(left),rays,retry}
  }
  bind(){
    document.body.dataset.input=this.input
    const scene=document.querySelector('#city')
    const steer=e=>{
      // Use thirds of the whole canvas, independent of the camera and wheel.
      const x=e.clientX/scene.clientWidth
      this.mouse=x<1/3?-1:x>2/3?1:0
    }
    window.addEventListener('pointerdown',e=>{
      document.body.classList.remove('nav')
      const pad=e.target.closest('.hold')
      if(this.mode()!=='play'){
        if(e.pointerType!=='mouse')this.choose('touch')
        return
      }
      if(e.button!==0)return
      if(pad){
        e.preventDefault()
        this.choose('touch')
        const k=pad.dataset.input
        this.ids.set(e.pointerId,k)
        if(k==='rays')this.latched=true
        pad.setPointerCapture(e.pointerId)
        this.action('gesture')
      }else if(e.target===scene){
        e.preventDefault()
        scene.focus({preventScroll:true})
        this.action('gesture')
        if(e.pointerType==='mouse'){this.choose('mouse');steer(e)}
        else this.choose('touch')
        this.ids.set(e.pointerId,'rays')
        this.latched=true
        scene.setPointerCapture(e.pointerId)
      }
    })
    window.addEventListener('pointermove',e=>{
      if(this.mode()!=='play'||e.pointerType!=='mouse'||e.buttons>1)return
      if(e.target!==scene){this.mouse=0;return}
      if(!e.movementX&&!e.movementY)return
      this.choose('mouse')
      steer(e)
    })
    scene.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')this.mouse=0})
    for(const ev of ['pointerup','pointercancel','lostpointercapture']){
      window.addEventListener(ev,e=>{this.ids.delete(e.pointerId)})
    }
    scene.oncontextmenu=e=>e.preventDefault()
    for(const el of document.querySelectorAll('.hold'))el.oncontextmenu=e=>e.preventDefault()
    window.addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return
      const {code}=e
      if(code==='Tab')document.body.classList.add('nav')
      if((code==='KeyM'||code==='KeyF')&&!e.repeat){
        e.preventDefault()
        this.action(code==='KeyM'?'mute':'fullscreen')
        return
      }
      if(code==='Escape'||code==='KeyP'){
        if(!e.repeat){e.preventDefault();this.action('escape')}
        return
      }
      if(this.mode()==='play'){
        if(!keys.has(code))return
        e.preventDefault()
        if(!e.repeat){
          this.choose('keys')
          this.action('gesture')
          this.down.add(code)
          if(code==='Space')this.latched=true
        }
        return
      }
      if(e.target.tagName==='INPUT'&&(code==='ArrowLeft'||code==='ArrowRight'||code==='Space'))return
      if(e.target.classList.contains('scroll')&&['ArrowUp','ArrowDown','Space'].includes(code)){
        if(code!=='ArrowUp'||e.target.scrollTop>0)return
      }
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code)){
        e.preventDefault()
        this.choose('keys')
        this.navigate(['ArrowUp','ArrowLeft'].includes(code)?-1:1)
      }
      if((code==='Enter'||code==='Space')&&!e.repeat){
        e.preventDefault()
        this.choose('keys')
        this.accept()
      }
    })
    window.addEventListener('keyup',e=>this.down.delete(e.code))
    window.addEventListener('gamepadconnected',e=>{this.connected=e.gamepad.index})
    window.addEventListener('gamepaddisconnected',e=>{
      if(e.gamepad.index===this.connected){
        this.connected=null;this.previous={};this.pad=empty()
        if(this.input==='pad'&&this.mode()==='play')this.action('pause')
      }
    })
  }
  elements(){
    const root=document.getElementById(this.mode())
    if(!root)return []
    const candidates=Array.from(root.querySelectorAll(focusable))
    if(this.mode()==='title')candidates.push(...document.querySelectorAll('#toolbar button'))
    return candidates.filter(el=>el.getClientRects().length)
  }
  navigate(dir,adjust=false){
    document.body.classList.add('nav')
    const current=document.activeElement,list=this.elements()
    if(!list.length)return
    if(adjust&&current.type==='range'){
      current.value=Number(current.value)+dir*5
      current.dispatchEvent(new Event('input',{bubbles:true}))
      return
    }
    const i=list.indexOf(current),to=list[i<0?0:(i+dir+list.length)%list.length]
    to.focus({preventScroll:true})
    to.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  accept(){
    const list=this.elements()
    const el=list.includes(document.activeElement)?document.activeElement:list.find(e=>e.tagName==='BUTTON')
    if(el?.classList.contains('scroll'))this.navigate(1)
    else el?.click()
  }
  poll(now){
    let pads
    try{pads=navigator.getGamepads?.()}catch{return}
    if(!pads)return
    const c=pads[this.connected]||Array.from(pads).find(p=>p?.connected)
    if(!c){this.pad=empty();return}
    this.connected=c.index
    const b=i=>!!c.buttons[i]?.pressed||c.buttons[i]?.value>.48
    const nowDown={
      left:b(14)||c.axes[0]<-.36,right:b(15)||c.axes[0]>.36,
      up:b(12)||c.axes[1]<-.56,down:b(13)||c.axes[1]>.56,
      rays:b(0)||b(7),back:b(1),retry:b(3),menu:b(9),mute:b(8),
    }
    const pressed=k=>nowDown[k]&&!this.previous[k]
    const dir=nowDown.up||nowDown.left?-1:nowDown.down||nowDown.right?1:0
    const nav=pressed('up')||pressed('down')||pressed('left')||pressed('right')
    const inUse=Object.keys(nowDown).some(pressed)
    if(inUse){
      this.choose('pad')
      this.action('gesture')
    }
    if(!nowDown.rays)this.ignoreA=false
    if(pressed('mute'))this.action('mute')
    if(pressed('menu')||pressed('back'))this.action('escape')
    else if(this.mode()==='play'){
      this.pad={left:nowDown.left,right:nowDown.right,rays:!this.ignoreA&&nowDown.rays,retry:nowDown.retry}
    }else if(pressed('rays')){
      this.accept()
    }else if(dir&&(nav||now>=this.repeatAt)){
      this.repeatAt=now+(nav?350:118)
      const active=document.activeElement
      if(active?.classList.contains('scroll')&&(nowDown.up||nowDown.down)&&
        (dir>0?active.scrollTop+active.clientHeight<active.scrollHeight-1:active.scrollTop>1)){
        active.scrollBy(0,dir*65)
      }else this.navigate(dir,nowDown.left||nowDown.right)
    }
    this.previous=nowDown
  }
}

// The legend doubles as feedback for mouse players. Its centre key means
// coasting, and the arrows show the left and right thirds of the screen.
export function buildLegend(kind){
  const key=(action,label)=>'<kbd data-control="'+action+'">'+label+'</kbd>'
  const m=kind==='mouse',g=kind==='pad'
  const labels=g?['◀','▶','A / ×']:m?['◀','▶','Click']:['A','D','Space']
  const track=m?key('rest','·'):''
  return '<span>'+key('left',labels[0])+track+key('right',labels[1])+(m?' Point to roll':' Roll')+'</span><span>'+key('rays',labels[2])+' Rays</span>'
}
