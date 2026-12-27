// The foreground uses the exact units in city.blood. Draw in local canvas
// coordinates (+y goes down) with the origin on the top left brass inlay.
export const tau=Math.PI*2
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const smooth=(a,b,x)=>{const n=clamp((x-a)/(b-a));return n*n*(3-2*n)}
export const range=(n,k)=>Math.abs(Math.sin(n*134.217+k*455.88)*41703.31)%1
export function gradient(c,x1,y1,x2,y2,...stops){
  const g=c.createLinearGradient(x1,y1,x2,y2)
  stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v))
  return g
}
export function glow(c,x,y,r,color,k=1){
  c.save()
  c.globalAlpha*=clamp(k)
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  c.restore()
}
export function circle(c,x,y,r,fill,stroke,width=1){
  c.beginPath();c.arc(x,y,r,0,tau)
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
export function line(c,color,width,...p){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.stroke()
}
export function poly(c,color,...p){
  c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.closePath();c.fill()
}
export function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
export function star(c,x,y,r,color){
  poly(c,color,x-r*.76,y,x-r*.15,y-r*.15,x,y-r,x+r*.15,y-r*.15,x+r*.76,y,x+r*.15,y+r*.15,x,y+r,x-r*.15,y+r*.15)
}
export function arc(c,x,y,r,start,end,color,w=1){
  c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=color;c.lineWidth=w;c.stroke()
}
export function curve(c,color,w,x,y,a,b,u,v){
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
export function stamp(w,h,k,paint){
  const canvas=document.createElement('canvas')
  canvas.width=Math.ceil(w*k);canvas.height=Math.ceil(h*k)
  const c=canvas.getContext('2d')
  c.scale(k,k)
  paint(c)
  return (out,x,y)=>out.drawImage(canvas,x,y,w,h)
}
export function cog(c,x,y,r,angle,count=16,base='#19324b',accent='#9e7146'){
  c.save();c.translate(x,y);c.rotate(angle)
  circle(c,0,0,r*.84,null,base,r*.16)
  circle(c,0,0,r*.76,null,accent,r*.022)
  circle(c,0,0,r*.91,null,accent,r*.018)
  for(let j=0;j<count;j++){
    const k=r*Math.PI/count*.84
    rect(c,-k*.5,-r,k,r*.16,base)
    line(c,accent,.75,-k/2,-r,-k/2,-r*.89)
    if(j%3===0) {
      rect(c,-r*.042,-r*.82,r*.084,r*.82,base)
      line(c,accent,.65,-r*.044,-r*.78,-r*.044,-r*.12)
      circle(c,0,-.84*r,.023*r,accent)
    }
    c.rotate(tau/count)
  }
  circle(c,0,0,r*.22,base,accent,1)
  circle(c,0,0,r*.128,accent,base,1)
  circle(c,0,0,r*.06,base)
  c.restore()
}
export function bolt(c,x,y,r=4){
  circle(c,x,y,r,'#41283a','#171b30',.75)
  circle(c,x,y-.3,r*.77,gradient(c,x,y-r,x,y+r,'#fff6ad','#e19346','#7b402c'))
  circle(c,x-r*.18,y-r*.28,r*.24,'#fff4b1')
}
export function lamp(c,x,y,on){
  c.save();c.translate(x,y)
  poly(c,'#121e36',-5,-6,0,-11,5,-6,4,5,0,8,-4,5)
  rect(c,-3,-5,6,9,on>.3?'#d99451':'#56657c')
  if(on>0){
    c.globalAlpha*=on
    rect(c,-2,-4,4,7,'#fff1ab');glow(c,0,0,29,'#ffac43a3')
  }
  line(c,'#71503f',.8,0,-6,0,5)
  c.restore()
}
export function string(c,x,y,toX,toY,dip,thickness=1.3,col='#14233d'){
  curve(c,col,thickness,x,y,(x+toX)*.5,(y+toY)*.5+dip,toX,toY)
}
export function tops(c,w,d,kind){
  const dock=kind===1, awning=kind===2, roof=kind===3, stone=kind>=8
  const base=dock?'#774338':stone?'#58627b':'#26425b'
  const hi=dock?'#bc7251':stone?'#9897a2':'#426484'
  const lo=dock?'#2f2131':stone?'#2c3856':'#13243d'
  const h=d*2
  // Bronze and slate relief with an ink contact shadow.
  c.save();c.lineCap='round'
  line(c,'#0a1327',h+3,0,d+1,w,d+1)
  line(c,gradient(c,0,0,0,h,hi,base,lo),h,0,d,w,d)
  rect(c,0,4,w,h-7,gradient(c,0,2,0,h,hi,base,lo))
  if(dock){
    for(let x=3;x<w-2;x+=24){
      const z=Math.min(w-x,23)
      rect(c,x,3,z,10,gradient(c,0,3,0,13,'#d5945e','#9b5742','#683b37'))
      line(c,'#2c2632',1.2,x,2,x,13)
      for(let k=0;k<4;k++)line(c,'#46243885',.6,x+1,5+2*k,x+z*range(x,k),5+2*k+.45)
      bolt(c,x+3,7,1.5)
    }
    line(c,'#cd8852',1,0,h-2,w,h-2)
  }else if(awning){
    const n=Math.round(w/11)
    for(let i=0;i<n;i++){
      const x=i*w/n,z=w/n
      const red=i%2===0
      rect(c,x,2,z+.1,9,gradient(c,0,1,0,11,...(red?['#ff9d71','#c3423b','#7a2b3a']:['#ffe3a5','#dcc78c','#956857'])))
      circle(c,x+z*.5,9,z*.49,red?'#b84139':'#e5b479')
    }
  }else if(roof){
    const n=Math.round(w/15)
    for(let i=0;i<n;i++) {
      const x=i*w/n,z=w/n
      poly(c,gradient(c,0,5,0,h,'#58708b','#2c4c68','#192b48'),x,4,x+z,4,x+z-2,h-5,x+z/2-3,h-3,x-3,h-5)
      line(c,'#16253e',1,x,5,x-3,h-5,x+z/2-3,h-3)
    }
    line(c,'#be7c4f',1,1,h-2,w,h-2)
  }else{
    for(let x=4;x<w-2;x+=18){
      if(stone){
        line(c,'#33415d',1,x,6,x,h-3)
        line(c,'#e4c49a61',.7,x+1,6,x+1,h-3)
        if(x<w-20)poly(c,'#353752',x+4,h/2+1,x+9,5,x+14,h/2+1,x+9,h-3)
      }else{
        line(c,'#112038',2,x,5,x+6,h-3,x+13,5)
        line(c,'#8690a4',.7,x+7,h-4,x+13,5)
      }
    }
    line(c,'#ab7043',1,0,h-2,w,h-2)
    line(c,'#ecb476',.8,1,h-3,w,h-3)
  }
  // Every solid, including a visually folding awning, has this fixed inlay.
  line(c,'#3d2330',5,0,1.9,w,1.9)
  line(c,gradient(c,0,0,w,0,'#ffcf79','#fff1af','#f2ac54','#fff2ac','#e59b53'),3.1,0,1.2,w,1.2)
  line(c,'#fff5c1',.9,0,0,w,0)
  for (const x of [0,w]){
    circle(c,x,d,d+.5,'#472e39','#12182e',1)
    circle(c,x,d,d-1,'#24324b','#efb064',1.35)
    bolt(c,x,d,d*.53)
    circle(c,x-1,d-2,1.3,'#fff8d3')
  }
  c.restore()
}
export function beamStamp(b,atlas,id){
  const w=Math.hypot(b.right-b.left,b.high-b.low)
  if(b.kind===0||b.kind===5)return null
  const style=b.kind===3?1:b.kind===4?4:b.kind===7?(id>19?5:0):b.kind===8?(id%2===1?5:2):b.kind===1?3:-1
  const h=style===3?(id===1?65:79):Math.min(w*.53,72)
  const img=stamp(w+40,112,2,c=>{
    c.translate(20,6)
    if(style>=0){
      const n=style===3&&id===3?3:1
      const sw=w/n
      const sx=512*(style%3),sy=style>2?557:158
      for(let i=0;i<n;i++)c.drawImage(atlas,sx,sy,512,330,i*sw-3,1,sw+6,h)
    }
    if(style<0||b.kind===1){
      tops(c,w,b.depth,b.kind)
    }else{
      // The painted relief is decorative below an exact capsule top.
      c.lineCap='round'
      line(c,'#281b2d',7,0,2,w,2)
      line(c,'#a66131',4.9,0,1.85,w,1.85)
      line(c,gradient(c,0,0,w,0,'#fff6b6','#ffcb60','#ffe4a3','#ffb764'),2.8,0,1,w,1)
      line(c,'#fff6c2',.8,0,0,w,0)
      for(const x of [0,w]){
        circle(c,x,b.depth,b.depth+.5,'#1e263e','#211729',1.6)
        circle(c,x,b.depth,b.depth-1,null,'#f3b35e',1.2)
        bolt(c,x,b.depth,b.depth*.59)
      }
    }
  })
  return c=>{
    c.save()
    c.translate(b.left,-b.low);c.rotate(Math.atan2(b.low-b.high,b.right-b.left))
    img(c,-20,-6)
    c.restore()
  }
}

export function ray(c,tip,lit=false){
  if(tip<18.6)return
  const dark='#612d22'
  const gold=gradient(c,-3,0,3,0,'#a24a29','#ffd66f','#fff9be','#ffb23b','#995024')
  const end=-tip
  poly(c,dark,-3.6,-12,-2.4,end+9,-3.5,end+7,0,end-.8,3.6,end+7,2.4,end+9,3.6,-12)
  poly(c,gold,-2.7,-12,-1.4,end+8,-2.7,end+7,0,end,2.7,end+7,1.4,end+8,2.7,-12)
  line(c,'#ffefa1',1,0,-15,0,end+4)
  if(tip>30){
    poly(c,'#18868e',-1.55,end+7,0,end+3,1.55,end+7,0,end+9)
    line(c,'#844e29',.7,-2.6,-22,2.6,-22)
    line(c,'#ffdb69',.8,-2.6,-23,2.6,-23)
    curve(c,'#713128',2.7,1,end+8,5.8,end+7,4,end+3)
    curve(c,'#ffda72',1.6,1,end+8,5.8,end+7,4,end+3)
  }
  if(lit)star(c,0,end,4,'#fff8ce')
}

export function sun(c,w,t,rules,impact=0){
  const flash=clamp(w.shot/6)
  const length=rules.rim+(rules.reach-rules.rim)*w.extension
  const falling=w.vy < -790
  const angle=w.angle
  c.save();c.translate(w.x,-w.y)
  c.save();c.globalCompositeOperation='lighter'
  glow(c,0,0,89+w.extension*15+flash*34,'#ff954231')
  glow(c,0,0,36+w.extension*15,'#ffb3296b')
  c.restore()
  c.save();c.rotate(angle)
  for(let i=0;i<8;i++){ray(c,length,w.socket||w.hook>=0);c.rotate(tau/8)}
  circle(c,0,0,18.3,gradient(c,-9,-17,10,16,'#fff49f','#e18d27','#fbc14a','#a54426'),'#3b2428',1.25)
  circle(c,0,0,16.7,'#683b26','#fff198',1)
  circle(c,0,0,15.2,'#2e3b4a','#c78943',.6)
  for(let i=0;i<8;i++){
    // The rivets rotate even with the telescopes closed.
    circle(c,0,-15.1,2.75,'#6d3425','#8a5524',.45)
    circle(c,0,-15.1,2.1,'#ffca53','#fff1a0',.42)
    circle(c,-.3,-15.7,.9,'#ffffe1')
    c.save();c.rotate(tau/16)
    star(c,0,-14.25,1.95,'#f6a33e')
    c.restore();c.rotate(tau/8)
  }
  circle(c,0,0,12,'#ca671c','#ffdf65',.85)
  c.restore()
  const g=c.createRadialGradient(-3,-4,1,0,0,11.7)
  g.addColorStop(0,'#fffef1');g.addColorStop(.74,'#fff4bf');g.addColorStop(1,'#ffd477')
  circle(c,0,0,11.4,g,'#814724',.65)
  const glance=clamp(w.vx/120,-1.6,1.6)
  const blink=Math.sin(2.03*t)>0.997
  const look=falling?2:clamp(-w.vy/290,-1,1)
  c.translate(glance,look)
  for(let i of [-1,1]){
    const x=i*3.45
    if(w.won)curve(c,'#673119',1.55,x-1.8,0,x,-3,x+1.8,0)
    else if(blink||impact>.6)line(c,'#673119',1.3,x-1.5,-.4,x+1.5,.1)
    else{
      c.beginPath();c.ellipse(x,-.7,falling?1.9:1.31,falling?2.95:2.45,0,0,tau)
      c.fillStyle='#482419';c.fill()
      circle(c,x-.34,-1.55,.44,'#ffedc3')
    }
  }
  if(falling)circle(c,0,4,1.5,'#5b2918')
  c.restore()
}
