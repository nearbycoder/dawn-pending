import {tau,clamp,smooth,range,star,poly,cog,rect,glow,gradient,line,arc,circle,bolt,beamStamp,sun,stamp,lamp,string} from './art.js'
import {house,arch,dock,transit,rack,railway} from './districts.js'
import {horizon,orrery,dome,lock} from './sky.js'

export async function pictures(){
  const frames={}
  await Promise.all(['tide','roofs','aerie','facades','ironwork','crown'].map(async key=>{
    const pic=new Image()
    pic.src=new URL('../media/'+key+'.webp',import.meta.url).href
    await pic.decode()
    frames[key]=pic
  }))
  return frames
}

const homes=[
  // House type, centre, street, painted width, opacity, depth
  [1,-77,-48,172,.78,1],
  [2,902,-84,221,.62,.9],[1,1033,-61,220,.92,1],
  [2,8,365,166,.84,1],[1,-119,435,238,.92,1],
  [2,904,338,206,.78,.94],[0,1042,336,242,.96,1],
  [1,168,505,176,.5,.85],[2,750,473,171,.63,.88],
  [1,96,721,175,.66,.93],[2,2,765,193,.96,1],
  [0,849,744,204,.73,.91],[1,973,758,285,.97,1],
  [0,166,905,167,.5,.84],[1,765,875,145,.55,.84],
  [0,28,1127,221,.89,.97],[2,-79,1166,193,.96,1],
  [1,914,1124,215,.81,.98],[2,1033,1155,235,.95,1],
  [1,163,1352,189,.62,.9],[2,808,1448,151,.5,.88],
  [2,3,1599,246,.85,1],[0,961,1585,250,.91,1],
  [0,192,1770,148,.53,.84],[1,777,1840,162,.55,.9],
  [2,890,2015,220,.75,.98],[1,993,2072,224,.92,1],
  [1,76,2053,229,.82,.96],[0,-75,2140,243,.94,1],
  [1,182,2287,144,.52,.87],[0,751,2253,146,.44,.88],
  [2,0,2457,205,.85,1],[1,943,2467,223,.84,1],
  [1,-68,2813,254,.9,.99],[2,1014,2868,234,.86,.98],
  [1,49,3032,191,.64,.93],[1,893,3017,189,.69,.93],
  [1,1018,3238,259,.8,1],[1,-12,3294,204,.83,1],
]

function terraced(c,x,y,size,level){
  const sign=x>480?-1:1
  c.save();c.translate(x,y);c.scale(sign,1)
  const z=size*.386
  const span=Math.max(180,(sign===1?x:960-x)+z+165)
  const stone=gradient(c,0,-4,0,332,'#1a273f','#182a46','#122341d5','#11244100')
  // A street rooted in the hillside, with a narrow retaining wall below it.
  c.fillStyle=stone
  c.beginPath();c.moveTo(z+2,-4);c.lineTo(z,17)
  c.quadraticCurveTo(z-28,19,z-29,81)
  c.lineTo(z-41,85);c.lineTo(z-42,144)
  c.quadraticCurveTo(-16,165,-26,315)
  c.lineTo(z-span,335);c.lineTo(z-span,-4);c.closePath();c.fill()
  rect(c,z-span,-5,span+5,12,'#17233b')
  rect(c,z-span,-5,span+5,1.4,'#a6815f')
  rect(c,z-span,1,span+5,1.2,'#475576')
  for(let u=z-12;u>z-span+30;u-=35){
    arc(c,u-12,25,13,Math.PI,tau,'#445372',2)
    line(c,'#354b67',2,u-25,25,u-25,73)
    if(u<z-37){
      rect(c,u-23,27,21,45,'#0b1d3560')
      line(c,'#12223c',1,u-13,27,u-13,66)
      if(level>-y-40)glow(c,u-13,26,16,'#fca54a53',.75)
      circle(c,u-13,26,1.5,level>-y-40?'#d5a063':'#3b4f70')
    }
  }
  for(let j=0;j<4;j++)line(c,'#96705753',.9,z-31-j*6,59+j*12,z-33-j*6,137)
  line(c,'#92725b87',.9,z,7,z-30,69,z-42,97,z-42,142)
  c.restore()
}
function post(c,x,y,h,t,level){
  c.save();c.translate(x,-y)
  c.globalAlpha=.74
  rect(c,-13,-h,26,h+6,gradient(c,-12,0,12,0,'#33405d','#171e35','#2d3957'))
  rect(c,-10,-h,1.2,h,'#bc8051')
  rect(c,8,-h,1.2,h,'#bc8051')
  rect(c,-22,-h,44,8,'#172239')
  poly(c,'#14243c',-19,-h,0,-h-24,19,-h)
  lamp(c,0,-h-21,smooth(y-50,y+50,level))
  for(let n=0;n<h-50;n+=50){
    rect(c,-13,-n-8,26,5,'#182438')
    rect(c,-13,-n-8,26,1,'#987953')
    bolt(c,0,-n-6,2.2)
  }
  c.restore()
}
const near=(alt,lo,hi,above,below)=>alt+above>lo&&alt-below<hi

function cutaway(c,game,img,v,t,level,motion){
  const {camY,camX,w,h}=v
  const lo=camY-h*.5,hi=camY+h*.5
  const s=game.state
  // Balconies and undercrofts carry each terrace into the city walls.
  for(const [type,x,y,size,opacity,depth] of homes){
    const dx=x+(camX-x)*(1-depth)*.17*motion
    const base=y+(camY-y)*(1-depth)*motion
    if(base<lo-10||base>hi+360||Math.abs(dx-camX)>w/2+size)continue
    c.save()
    c.globalAlpha=opacity
    terraced(c,dx,-base,size,level)
    c.restore()
  }
  // Distant decorated stacks slide slowly past the masonry in the foreground.
  for(const [type,x,y,size,opacity,depth] of homes){
    const dx=x+(camX-x)*(1-depth)*.17*motion
    const base=y+(camY-y)*(1-depth)*motion
    if(!near(base,lo,hi,size*2,0)||Math.abs(dx-camX)>w/2+size/2)continue
    c.save();c.globalAlpha=opacity
    house(c,img.facades,type,dx,base,size,level,t,.51,false,x)
    c.restore()
  }
  transit(c,lo,hi,level,t,motion)
  for(const y of [686,1043,1732,2040,2787,3351]){
    if(!near(y,lo,hi,145,155))continue
    c.save();c.globalAlpha=.6
    const x=(y===686||y===1732||y===2787)?895:16
    cog(c,x,-y,101,t*.03+level*.00024,36,'#18213b','#98704e')
    cog(c,x+144,-y+68,64,-t*.05-level*.00039,27,'#102238','#92684d')
    c.restore()
  }
  if(camY>2260 && camY<4005){
    for(const y of [2770,3450])if(near(y,lo,hi,285,285))orrery(c,y,level,t)
  }
  if(near(0,lo,hi,460,110)){
    c.save();c.globalAlpha=.88
    arch(c,288,-15,158,124,0)
    rect(c,286,-16,162,5,'#152641')
    rect(c,286,-16,162,1,'#ba8e6d')
    house(c,img.facades,0,367,12,213,level,t,.22,true)
    c.restore()
    dock(c,level,t)
  }
  // Towers and corbels connect the narrow landing surfaces to the district.
  for(let i=5;i<game.beams.length;i++){
    const b=game.beams[i]
    if(!near(b.low,lo,hi,100,315))continue
    const y=-b.low+8,x=b.left,w=b.right-x
    if(b.kind===5){
      post(c,x,b.low-173,203,t,level)
      post(c,b.right,b.low-170,197,t,level)
    }else if(b.kind===6 || b.kind===10 || b.kind===9){
      if(b.kind===6){
        const dir=x<480?-1:1
        const a=dir<0?b.right:b.left
        const z=dir<0?87:919
        // Two bascule spans. The middle stays open to the water.
        string(c,z,y-133,a,y-18,41,2.5,'#222c44')
        string(c,z,y-129,a,y-14,41,1,'#a67048')
        for(let j=8;j<w;j+=24){
          const f=j/Math.abs(a-z)
          const h=18+115*f-82*f*(1-f)
          line(c,'#27314c',1.7,a+j*dir,y-h,a+j*dir,y)
        }
        line(c,'#27314c',3,x,y-25,x+w,y-25)
        line(c,'#ba8757',.9,x,y-27,x+w,y-27)
        for(let j=4;j<w;j+=17)line(c,'#27314c',2,x+j,y-25,x+j,y)
        for(const q of [x+4,x+w-4]){
          line(c,'#222b44',3,q,y-32,q,y)
          lamp(c,q,y-33,smooth(b.low-76,b.low-35,level))
        }
      }
    }else{
      c.save();c.globalAlpha=.8
      if(b.kind===7){
        const dir=x>480?1:-1
        const wall=dir===1?b.right+48:b.left-48
        const point=dir===1?b.left:b.right
        const anchor=dir===1?991:-31
        for(const d of [-40,52]){
          const end=y+d+(d>0?-70:-92)
          string(c,anchor,end,wall,y+d,46,2.7,'#17253e')
          string(c,anchor,end-3,wall,y+d-3,46,.75,'#a4704a')
        }
        for(const d of [-44,50,79]){
          rect(c,wall-8,y+d,16,6,'#16243b')
          line(c,'#9c6747',1,wall-8,y+d,wall+8,y+d)
        }
        line(c,'#1b2a40',7,point,y,wall,y+48,wall,y-28)
        line(c,'#bd8054',1,point,y+3,wall,y+51)
        line(c,'#1a273f',4,point,y+3,wall,y+3)
        line(c,'#1a273f',2,point+dir*28,y+3,point+dir*28,y+14)
        rect(c,wall-5,y-49,10,132,'#172238')
        rect(c,wall-3,y-49,1,130,'#b2885e')
        lamp(c,wall,y-55,smooth(b.low-65,b.low+5,level))
      }else{
        if(i===7 || b.kind===8){
          line(c,'#1f2c45',1.8,x+w*.5,y+12,x+w*.5,y+54)
        }
        if(i===7||i===9||i===16||i===17||i===25||i===27){
          const endX=x>480?1032:-65
          for(let off of [0,11])string(c,x+w/2,y+43+off,endX,y-49+off,55,1.65,'#142338')
        }
        if(b.kind===8){
          line(c,'#363149',1.25,x+w*.5,y+47,x+w*.5,y+66)
          star(c,x+w*.5,y+69,5,'#f8c678')
        }
      }
      c.restore()
    }
  }
  if(near(420,lo,hi,405,40))rack(c,game.rules,s,t)
  if(near(3917,lo,hi,380,650))dome(c,level,t,img.crown)
  for(let j=0;j<2;j++){
    const x=j?960:0,side=j?1:-1
    if(Math.abs(x-camX)>w*.5+3)continue
    c.save();c.translate(x,0);c.scale(side,1);c.globalAlpha=.82
    rect(c,0,-hi,13,h,'#142037');rect(c,1,-hi,1.8,h,'#ae845b')
    rect(c,10,-hi,3,h,'#5d5563')
    for(let i=Math.ceil(lo/74);i<=hi/74;i++){
      rect(c,0,-i*74,18,7,'#131b32')
      rect(c,0,-i*74,18,1,'#ae7e53')
      bolt(c,6,-i*74+3,2.4)
    }
    c.restore()
  }
}

function angleHint(c,s,rules,beams){
  if(s.ground<0||s.extension>0.05||s.socket||s.rack||s.hook>=0||Math.abs(s.vx)>155)return
  // Indicate the currently loaded rivet on a resting rim.
  const normal=Math.atan2(s.nx,s.ny),step=rules.tooth
  const ray=s.angle-Math.round((s.angle-normal)/step)*step
  c.save();c.translate(s.x,-s.y);c.rotate(ray)
  line(c,'#ffe9a6cc',1.5,0,-20,0,-26)
  poly(c,'#ffecb0',-3,-24,0,-30,3,-24)
  circle(c,0,15,3.5,null,'#fff4a4',1.2)
  c.restore()
}


// Wait for a player who has come to rest. A small glint indicates the next
// landing. On a narrow camera a chevron instead points beyond the frame.
function glint(c,s,beams,v,t,rest){
  if(rest<1||s.socket||s.ground<1||s.ground>28||s.rack||s.hook>=0)return
  if(s.ground===3&&s.x<778||s.ground===11&&s.x<735)return
  const target=({3:5,5:7,11:14,12:14})[s.ground]||s.ground+1
  const b=beams[target]
  const x=target===11?191:target===19?298:target===7?590:(b.left+b.right)/2
  const margin=v.w*.5-30
  const cx=clamp(x,v.camX-margin,v.camX+margin)
  const beyond=Math.sign(x-cx)
  const y=-(b.low+b.high)/2-24
  c.save()
  c.translate(cx,y)
  c.globalAlpha=.81*smooth(1,1.6,rest)
  const pulse=1+Math.sin(t*3.5)*.16
  glow(c,0,0,19*pulse,'#ffb65084')
  if(beyond){
    c.scale(beyond,1)
    poly(c,'#13253c',-8,-10,8,0,-8,10)
    line(c,'#ffda85',2.4,-5,-7,4,0,-5,7)
  }else{
    star(c,0,0,6*pulse,'#ffea99')
    line(c,'#ffd97c',1,-14,1,-9,1)
    line(c,'#ffd97c',1,9,1,14,1)
  }
  c.restore()
}

export class Scene{
  constructor(canvas,game,images){
    this.canvas=canvas
    this.c=canvas.getContext('2d',{alpha:false})
    this.game=game
    this.images=images
    this.layers=game.beams.map((b,i)=>beamStamp(b,images.ironwork,i))
    this.particles=[]
    this.tail=[]
    this.rings=[]
    this.motion=true
    this.aim=true
    this.damage=0
    this.now=0
    this.rest=0
    this.camera=null
    this.level=game.state.y
    this.victory=0
    this.resize()
  }
  resize(){
    const {width,height}=this.canvas.getBoundingClientRect()
    if(!width||!height)return
    const k=Math.min(2,devicePixelRatio||1,Math.sqrt(2700000/(width*height)))
    this.canvas.width=Math.round(width*k);this.canvas.height=Math.round(height*k)
    const ratio=width/height
    const h=Math.max(height<470?516:610,Math.min(1220,476/ratio))
    this.v={w:h*ratio,h,scale:this.canvas.height/h,camX:480,camY:130,room:clamp((height-480)/365)}
    this.camera=null
  }
  event(s){
    if(!this.motion)return
    const code=s.event
    if(![2,4,5,6,7,8,9,10,11,12,13,14].includes(code))return
    if(code===4||code===5||code===14)this.damage=clamp(s.force/720)
    if(code===12)this.damage=1
    if(code===12||code===13||code===6||code===9){
      const large=code===12||code===13
      this.rings.push({x:s.x,y:s.y,t:0,life:large?.62:.35,max:large?148:67,
        col:code===12?'#ff893e':code===13?'#ffef91':'#abffe3'})
    }
    const count=code===13?105:code===12?43:code===2?14:code===14?39:code===8?4:8
    const color=code===14?'#ace9ff':code===12?'#ff7443':code===9?'#9bffdb':'#ffd878'
    for(let i=0;i<count;i++){
      const a=range(i,s.ticks)*tau
      const strength=(code===13?570:code===12?368:code===14?315:172)*(.21+range(i,42)*.85)
      const life=.29+range(i,s.ticks+19)*(code===13?1.7:.32)
      let x=s.x,y=s.y-14
      if(code===2||code===5){x-=s.nx*18;y=s.y-s.ny*19}
      if(code===8){x=this.game.rules.rackX+11;y=s.y}
      this.particles.push({x,y,vx:Math.sin(a)*strength,vy:Math.cos(a)*strength+(code===14?258:60),life,full:life,color,size:1.1+range(i,1)*3.4})
    }
  }
  reset(){
    this.particles.length=0;this.tail.length=0;this.rings.length=0;this.rest=0
    this.level=this.game.state.y;this.damage=0;this.victory=0;this.camera=null
  }
  draw(dt=1/60){
    const c=this.c, v=this.v,{w,h,scale}=v
    const {state:s,beams,rules}=this.game
    const motion=this.motion?1:0
    const time=this.now+=dt
    const t=motion?time:0
    const targetX=w>=1016?480:clamp(s.x+(s.vx*.19+12)*motion,w/2-18,978-w/2)
    const falling=s.vy < -650
    // Hold enough clear water below the wheel for the controls and the
    // longest two-line caption. Ease the lead in and out of a fast fall.
    const low=.075+v.room*(this.docked?.081:.133)
    const down=smooth(390,960,-s.vy)
    const leadY=s.socket?0:h*((.095+(low-.095)*(1-smooth(70,210,s.y)))*(1-down)-down*.19)
    const targetY=clamp(s.y+leadY,-51+h*low,rules.sky+6)
    if(!this.camera){
      v.camX=targetX;v.camY=targetY;this.camera=true
    }
    v.camX+=(targetX-v.camX)*(1-Math.exp(-dt*7.8))
    v.camY+=(targetY-v.camY)*(1-Math.exp(-dt*(falling?8:5.9)))
    // Keep a falling wheel in frame on small landscape and during resizes.
    v.camY=clamp(v.camY,s.y-h*.31,s.y+h*.245)
    this.level+=(s.y-this.level)*(1-Math.exp(-dt*6))
    if(s.won)this.victory+=dt
    c.setTransform(scale,0,0,scale,0,0)
    horizon(c,this.images,v,s,t,this.level,motion)
    c.save()
    c.translate(w*.5-v.camX,h*.5+v.camY)
    const lo=v.camY-h/2,hi=v.camY+h/2
    cutaway(c,this.game,this.images,v,t,this.level,motion)
    if(lo<69) {
      rect(c,v.camX-w*.5,68,w,300,gradient(c,0,68,0,182,'#082a4aa0','#10284385','#10284200'))
      for(let j=0;j<40;j++){
        const x=range(j,7)*1040-40,y=69+range(j,99)*86
        line(c,'#5190ab74',.65,x,y,x+Math.sin(t*1.7+j)*6+15,y)
      }
    }
    // Dust and airborne flecks against a slightly cooler distance.
    for(let i=0;i<39*motion;i++){
      const x=range(i,58)*1120-80+Math.sin(i+t*.8)*8
      const y=((range(i,14)*h+t*6+v.camY*.67)%h)-hi
      if(i%5)circle(c,x,y,.72,'#ffefd973')
      else star(c,x,y,2.4,'#ffd982aa')
    }
    if(s.y<rules.sky+160&&hi>rules.sky-110)lock(c,s,rules,t)
    for(let i=1;i<beams.length;i++){
      const b=beams[i]
      if(b.low<lo-55||b.low>hi+80)continue
      if(b.kind===5)railway(c,b,s,t)
      else this.layers[i](c)
    }
    this.rest=s.ground>0&&Math.abs(s.vx)<39?this.rest+dt:0
    if(this.aim)glint(c,s,beams,v,t,this.rest)
    // Local contact pool and occlusion, even on an inclined rooftop.
    if(s.ground>=0){
      const b=beams[s.ground]
      c.save()
      c.translate(s.x-s.nx*(s.extension*30+18),-s.y+s.ny*(s.extension*30+18))
      c.rotate(Math.atan2(b.low-b.high,b.right-b.left))
      c.scale(1,.22);glow(c,0,7,34,'#0d1026b5')
      c.globalCompositeOperation='lighter';glow(c,0,0,29,'#ffce6468')
      c.restore()
    }
    if(motion){
      for(const ring of this.rings){
        ring.t+=dt
        const u=clamp(ring.t/ring.life)
        const radius=22+(1-(1-u)**2)*ring.max
        c.globalAlpha=.82*(1-u)
        circle(c,ring.x,-ring.y,radius,null,ring.col,3.5*(1-u)+.2)
        circle(c,ring.x,-ring.y,radius*.85,null,ring.col,1.2)
        for(let i=0;i<8;i++){
          const a=i*tau/8
          star(c,ring.x+Math.cos(a)*radius,-ring.y+Math.sin(a)*radius,7*(1-u),ring.col)
        }
      }
      c.globalAlpha=1
      this.rings=this.rings.filter(ring=>ring.t<ring.life)
      this.tail.push([s.x,-s.y,time])
      this.tail=this.tail.filter(p=>time-p[2]<.27)
      for(const [x,y,born] of this.tail){
        const a=1-(time-born)/.27
        c.globalAlpha=.52*a;circle(c,x,y,2.1*a,'#fff7bd')
        if(falling)star(c,x+Math.cos(y)*7,y,3.2*a,'#ffbf53')
      }
      c.globalAlpha=1
      for(const p of this.particles){
        p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=420*dt;p.life-=dt
        const a=clamp(p.life/p.full)
        c.globalAlpha=a;star(c,p.x,-p.y,p.size*a,p.color)
      }
      c.globalAlpha=1
      this.particles=this.particles.filter(p=>p.life>0)
    }
    sun(c,s,t,rules,this.damage)
    if(this.aim)angleHint(c,s,rules,beams)
    if(s.y<280){
      const y=69
      const k=1-smooth(-50,230,s.y)
      for(let j=0;j<29;j++){
        const wid=(.1+range(j,43))*18*(1+j*.035)
        const x=s.x+Math.sin(j*9+t*3.3)*7
        c.globalAlpha=clamp((.53-j/60)*k)
        line(c,'#ffd177',1.3,x-wid,y+j*2.7,x+wid,y+j*2.7)
      }
      c.globalAlpha=1
      // Non-solid crests sit just over the bottom of a wet wheel.
      for(let u=0;u<960;u+=9){
        const f=Math.sin(u*.05+t*1.6)
        line(c,'#7bcce398',1.3,u,69+f,u+9,69+f)
      }
    }
    this.damage=Math.max(0,this.damage-dt*5)
    c.restore()
    const shade=c.createRadialGradient(w*.5,h*.48,Math.min(h,w)*.3,w*.5,h*.5,Math.hypot(w,h)*.58)
    shade.addColorStop(0,'#07152b00');shade.addColorStop(1,'#01091e89')
    rect(c,0,0,w,h,shade)
    if(s.won){
      const a=smooth(0,2,this.victory)
      if(motion){
        c.save();c.translate(w/2,h/2)
        c.globalCompositeOperation='lighter'
        const strength=smooth(0,.74,this.victory)
        const length=Math.max(w,h)*strength
        c.rotate(time*.042)
        for(let n=0;n<16;n++){
          c.rotate(tau/16)
          const b=n%2?length*.115:length*.036
          c.globalAlpha=(.14+.03*Math.cos(t*7+n))*strength
          poly(c,gradient(c,0,-36,0,-Math.max(length,1),'#ffec9a','#ffda74aa','#f8bd3d00'),-4,-32,4,-32,b,-length,-b,-length)
        }
        c.restore()
      }
      glow(c,w/2,h/2,100+Math.max(w,h)*a,'#ffe393b3',a)
    }
  }
}
