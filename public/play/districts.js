import {arc,bolt,circle,clamp,cog,curve,glow,gradient,lamp,line,poly,range,rect,smooth,star,string,tau} from './art.js'

// Frame data in the painted facade atlas. Each light has two shutters that
// close at the height of the passing hub. None of this touches the colliders.
const blocks=[
  [[154,268,382],[410,533,658],47,75],
  [[665,774,883],[398,527,645,762],45,73],
  [[1161,1277,1393],[408,532,655],48,74]
]
export function house(c,img,style,cx,base,size,level,t,shade=.37,shop=false,address=cx){
  c.save()
  const scale=size/512, top=-base-1008*scale
  c.translate(cx-size/2,top);c.scale(scale,scale)
  const offset=style*512
  c.drawImage(img,offset,0,512,1024,0,0,512,1024)
  const seed=Math.abs(style*139+Math.trunc(address/11))
  const tint=smooth(base-10,base+size*1.8,level)
  const alpha=c.globalAlpha
  // Blue glass and shop interiors fade into warm stone as the light rises.
  if(shade>0){
    c.globalAlpha=alpha*shade*(1-.42*tint)
    const x=style===0?84:style===1?99:67
    rect(c,x,354,512-x*2,645,gradient(c,0,354,0,999,'#14244765','#18203ec9','#11223c'))
    c.globalAlpha=alpha
  }
  if(!shop){
    const light=smooth(base+12,base+64,level)
    const doors=style===0?[[131,824,278,121]]:style===1?[[224,857,76,93]]:[[109,856,40,66],[357,856,40,66]]
    for(const [x,y,w,h] of doors){
      c.globalAlpha=alpha*.83*(1-light)
      rect(c,x,y,w,h,'#10233c')
      for(let u=0;u<h;u+=8)line(c,'#36435b',1,x,y+u,x+w,y+u)
      c.globalAlpha=alpha
      if(light)glow(c,x+w/2,y+h/2,w*.46+23,'#ffae487a',light)
    }
  }
  const [cols,rows,w,h]=blocks[style]
  for(let i=0;i<rows.length;i++)for(let j=0;j<cols.length;j++){
    const x=cols[j]-offset,y=rows[i]
    const height=base+(1008-y)*scale
    const random=range(1+i*3+j,seed)
    const open=smooth(height-12,height+19,level+random*23)
    const flicker=.967+.033*Math.sin(t*3.5+i+j)
    c.save();c.translate(x,y)
    c.beginPath();c.roundRect(-w/2,-h/2,w,h,[w/2,w/2,0,0]);c.clip()
    rect(c,-w,-h,w*2,h*2,'#10223a')
    if(open>0){
      c.globalAlpha=Math.min(1,alpha*1.29)*open*flicker
      const warm=random>.45
      rect(c,-w/2,-h/2,w,h,gradient(c,0,-h/2,0,h/2,warm?'#ef833b':'#de6e48',warm?'#ffe990':'#ffcf69','#eb984d'))
      if(random>.865){
        // A silhouette peeks out or waves once from a morning window.
        const a=5+Math.sin(t*1.7+random*4)*3
        const dy=28*(1-open)
        const coat='#693237'
        circle(c,a,dy+1,7,coat)
        poly(c,coat,a-10,dy+33,a-8,dy+10,a,dy+4,a+9,dy+9,a+13,dy+41)
        line(c,coat,4,a-5,dy+11,a-13,dy+5,a-17+4*Math.sin(t*4.3),dy-8)
      }else if(random<.129){
        const cat='#542a32'
        circle(c,8,32,9,cat)
        circle(c,9,20,6,cat)
        poly(c,cat,3,21,2,10,9,17,15,11,14,23)
        curve(c,cat,3,9,33,-12,40,-14+Math.sin(t*1.4)*4,14)
      }
      rect(c,-1.6,-h/2,3.2,h,'#5f3e36')
      for(let k of [-10,13])rect(c,-w/2,k,w,2.9,'#604038')
      if(style===2){
        for(const side of [-1,1]){
          c.save();c.scale(side,1)
          poly(c,'#ab4635',w/2,-h/2,7,-h/2,w/2-6,6,11,h/2,w/2,h/2)
          line(c,'#753a31',2,w/2-6,5,w/2,5)
          c.restore()
        }
      }
    }
    c.restore()
    if(open>0){
      c.save();c.globalCompositeOperation='lighter'
      glow(c,x,y,83,'#ff8c3861',open)
      c.restore()
    }
    c.save();c.translate(x,y)
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      const z=(w*.52)*(1-open)
      if(z>.15){
        rect(c,w/2-z,-h/2+3,z,h-3,gradient(c,0,-h/2,0,h/2,'#37445b','#1b3345','#152138'))
        for(let yy=-h/2+9;yy<h/2;yy+=7)line(c,'#6071818f',1.1,w/2-z,yy,w/2,yy)
        line(c,'#96755b',1.7,w/2-z,-h/2+3,w/2-z,h/2)
      }
      c.restore()
    }
    c.restore()
  }
  if(shop){
    const a=smooth(73,127,level)
    // Shopfront counter, lit oven, baker and his two cups.
    c.save()
    rect(c,121,822,286,136,'#0b162b')
    c.globalAlpha*=a
    c.drawImage(img,121,822,286,136,121,822,286,136)
    glow(c,245,880,240,'#ff9e3582')
    c.save();c.translate(272+Math.sin(t*.7)*8,895+(1-a)*30)
    circle(c,0,-12,14,'#482d2b')
    poly(c,'#382434',-21,34,-18,6,-10,-6,8,-6,21,6,27,34)
    rect(c,-12,-31,24,12,'#e3b282')
    for(let i=-1;i<=1;i++)circle(c,i*10,-33-Math.cos(i)*6,10,'#ffe3ad')
    line(c,'#dba97c',4,-13,0,-11,9,9,9,12,0)
    rect(c,-11,9,20,22,'#dba97c')
    circle(c,-8,-10,1.5,'#ffdb91')
    c.restore()
    rect(c,135,922,178,8,'#4b2d33')
    for(let x of [169,204]){
      rect(c,x,907,17,14,'#ffeab9');rect(c,x,910,17,2,'#31536a')
      circle(c,x+18,913,4,null,'#ffeab9',2)
      curve(c,'#fff4cfbb',1.9,x+8,903,x+Math.sin(t*2)*8,895,x+10,884)
    }
    c.restore()
    const z=132*(1-a)
    if(z>.1){
      rect(c,119,819,290,z,'#202b42')
      for(let i=3;i<z;i+=10)line(c,'#38465b',1.6,119,819+i,409,819+i)
      line(c,'#96755b',4,119,819+z,409,819+z)
    }
  }
  c.restore()
}

export function arch(c,x,y,w,h,lit){
  c.save();c.translate(x,y)
  const k=Math.min(w*.28,47)
  c.fillStyle=gradient(c,0,0,w,0,'#14263b','#233852','#101c32')
  c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,h)
  c.lineTo(w-12,h);c.lineTo(w-12,k+23)
  c.bezierCurveTo(w-12,8,12,8,12,k+23)
  c.lineTo(12,h);c.lineTo(0,h);c.closePath();c.fill()
  c.strokeStyle='#a37c587a';c.lineWidth=1;c.stroke()
  rect(c,1,15,w-2,1,'#cb904977')
  for(const ix of [0,w-10]){
    rect(c,ix,0,10,h,'#14243a')
    rect(c,ix+3,0,2,h,'#52627a')
    rect(c,ix+6,0,1,h,'#a37b54')
    for(let n=28;n<h;n+=72){
      rect(c,ix-1,n,12,7,'#29364b');rect(c,ix-1,n,12,1,'#af8857')
      bolt(c,ix+5,n+4,1.8)
    }
  }
  for(let i=20;i<w-15;i+=15)circle(c,i,8,1.2,'#a78359')
  if(lit>0)lamp(c,w/2,38,lit)
  c.restore()
}
function boat(c,x,y,size,t){
  c.save();c.translate(x,y+Math.sin(1.3*t+x)*1.3);c.rotate(.025*Math.sin(.83*t+x));c.scale(size,size)
  const ink='#101c33'
  poly(c,ink,-39,-8,41,-10,28,3,-27,3)
  line(c,'#b77c4b',1,-37,-7,39,-9)
  rect(c,-14,-19,30,11,'#21304a')
  for(let i=-10;i<14;i+=7)rect(c,i,-17,4,5,'#efac61')
  rect(c,-7,-65,1.6,47,ink)
  line(c,ink,1,-39,-8,-6,-61,33,-9)
  poly(c,'#414a5a',-4,-54,-2,-24,21,-24)
  rect(c,-18,-21,38,3,ink)
  poly(c,'#975352',-6,-65,10,-64,-6,-60)
  glow(c,-2,-14,20,'#ffd0824d')
  c.restore()
}
function cafe(c,x,y,a,t){
  c.save();c.translate(x,y)
  for(let side of [-1,1]){
    c.save();c.translate(26*side*a,0);c.rotate(side*(1-a)*.7)
    line(c,'#12203c',2,-5,-14,6,0);line(c,'#14233f',2,5,-15,-5,0)
    rect(c,-7,-14,14,3,'#b87147');rect(c,side*6,-28,2,17,'#56413b')
    c.restore()
  }
  line(c,'#122442',2,-6,0,0,-8,7,0);rect(c,-1,-22,2,19,'#392c39')
  c.save();c.translate(0,-22);c.rotate((1-a)*1.48)
  rect(c,-16,-2,32,3,'#94513c');rect(c,-15,-3,30,1,'#fbc081')
  if(a>.9){
    rect(c,-6,-7,5,4,'#ffe7ae')
    curve(c,'#ffead388',.6,-3,-8,-5+Math.sin(t*2)*2,-11,-3,-14)
  }
  c.restore();c.restore()
}
function awning(c,x,y,w,a){
  c.save();c.translate(x,y)
  c.scale(1,.14+.86*a)
  const n=Math.floor(w/11)
  for(let i=0;i<n;i++){
    const u=i*w/n,z=w/n
    const red=i%2===0
    poly(c,red?'#a63836':'#ddba8b',u+1,0,u+z+1,0,u+z+2,20,u+1,20)
    circle(c,u+z/2+1,20,z*.51,red?'#cc5141':'#f0cb8a')
    line(c,'#ffde9575',.7,u+1,0,u+1,20)
  }
  c.restore()
}
export function dock(c,level,t){
  // Foreground dock piles, ropes, suspended lights and boat.
  boat(c,476+Math.sin(.3*t)*4,54,1.22,t)
  boat(c,765,34,.74,t+4)
  for(let x of [62,108,221,270]){
    rect(c,x-5,-12,11,112,gradient(c,x-5,0,x+6,0,'#5c3d32','#402d35','#161c31'))
    rect(c,x-6,-11,13,3,'#b07548')
    for(let y of [-7,-4,-1,27,30,32])line(c,'#aa865c',1,x-6,y,x+6,y)
    rect(c,x+3,14,1,57,'#65433b')
  }
  line(c,'#251e32',6,64,26,103,63,139,24)
  line(c,'#372336',6,180,26,235,60,270,22)
  string(c,59,-8,106,-4,13,2,'#b08564')
  string(c,109,-8,220,-5,15,1.9,'#947457')
  string(c,221,-6,272,-9,12,2,'#b48358')
  // The curb marks the point where the opening roll settles.
  poly(c,'#8e523b',242,0,245,-5,257,-5,261,0)
  line(c,'#fbca79',1,243,-4,257,-4)
  rect(c,62,-74,4,74,'#152139')
  line(c,'#be865c',.8,65,-72,65,-2)
  line(c,'#172038',3,62,-69,85,-69,85,-61)
  lamp(c,85,-54,.7+.3*Math.sin(t*.8))
  const a=smooth(78,125,level)
  awning(c,318,-121,107,a)
  glow(c,371,-69,69,'#ff963964',a)
  for(let x of [529,746,914]) {
    rect(c,x-5,-259,11,340,gradient(c,x-5,0,x+6,0,'#634343','#3a2d39','#162038'))
    rect(c,x+1,-246,1,300,'#be866053')
    for(let y=-228;y<70;y+=64){
      rect(c,x-6,y,13,6,'#1a293a');rect(c,x-6,y,13,1,'#a07951')
    }
  }
  for(let [x1,x2] of [[531,745],[746,914]]){
    line(c,'#1d293a',7,x1,-239,x2,-60);line(c,'#182535',7,x1,-60,x2,-239)
    line(c,'#96654782',.8,x1,-237,x2,-58)
    string(c,x1,-222,x2,-226,56,1.3,'#282235')
    for(let k=1;k<10;k++){
      let f=k/10,x=x1+(x2-x1)*f,y=-222-4*f+112*f*(1-f)
      const on=smooth(191+k*5,260+k*5,level)
      circle(c,x,y+4,2.1,on>.55?'#ffcf74':'#555069')
      glow(c,x,y+4,13,'#ffbb489c',on)
    }
  }
  awning(c,672,-328,86,smooth(235,278,level))
  for(let x of [673,756])rect(c,x,-318,2,57,'#423340')
  for(let x=682;x<754;x+=14){
    const k=Math.sin(t*1.3+x)*1.5
    line(c,'#161c33',.8,x,-316,x+k,-300)
    poly(c,'#86a4ad',x+k,-304,x+3+k,-307,x+k,-299,x+3+k,-293,x+k,-289,x-3+k,-294,x+k,-299,x-3+k,-307)
    circle(c,x+.6+k,-293,.7,'#1e2734')
  }
  cafe(c,864,-260,smooth(255,313,level),t)
}
function tram(c,x,y,scale,on,t){
  c.save();c.translate(x,y);c.rotate(Math.sin(t*1.8)*.025);c.scale(scale,scale)
  line(c,'#14233b',2,0,0,0,14);line(c,'#14233b',1,-13,17,0,6,13,17)
  rect(c,-27,15,54,27,'#20263c')
  rect(c,-29,14,58,3,'#9a6555')
  rect(c,-26,18,52,20,'#904639')
  rect(c,-26,32,52,2,'#e1a964')
  for(let i=-23;i<22;i+=8){
    rect(c,i,20,6.1,9,on? '#ffce72':'#555a6a')
    if(on)glow(c,i+3,24,10,'#ffb15061')
  }
  circle(c,-23,37,1.6,'#ffe7a4')
  circle(c,23,37,1.6,'#ff7545')
  line(c,'#141b31',1.5,-6,0,6,0)
  c.restore()
}
export function transit(c,lo,hi,level,t,amount){
  for(const [y,dir] of [[1128,1],[1537,-1],[2050,1],[2320,-1]]){
    if(y<lo-120||y>hi+140)continue
    c.save();c.globalAlpha*=.64
    const x1=-180,x2=1140
    const a=clamp((level-y+180)/390)
    const f=(.13+y*.006+(t*.02+level*.000105)*dir*amount+4)%1
    const start=-y,end=-y-92*dir
    string(c,x1,start,x2,end,75,1.2);string(c,x1,start-5,x2,end-5,75,.6)
    tram(c,x1+(x2-x1)*f,start+(end-start)*f+150*f*(1-f),.85,a>.36,t)
    c.restore()
  }
  for(const y of [916,1820,2515]){
    if(y<lo-55||y>hi+205)continue
    const n=smooth(y-15,y+65,level)
    for(let j=0;j<5;j++)cafe(c,88+j*47,-y,n,t+j)
    rect(c,5,-y,324,6,'#1a2749')
    rect(c,5,-y,324,1.2,'#af8059')
    for(let j=45;j<300;j+=64){
      arc(c,j,-y+29,28,Math.PI,tau,'#1e2f4c',4.3)
      line(c,'#1d2a42',4,j-21,-y+7,j-23,-y+46,j+23,-y+7)
      line(c,'#ba8e587a',1,j-21,-y+9,j-22,-y+48,j+23,-y+9)
      lamp(c,j,-y+12,n)
    }
    string(c,7,-y-79,312,-y-59,38,1.2)
    for(let j=22;j<310;j+=25){
      const f=(j-7)/305,sy=-y-76+f*20+76*f*(1-f)
      circle(c,j,sy,2,n>.4?'#ffc776':'#52485a')
      if(n>0)glow(c,j,sy,12,'#fcd376b9',n)
    }
  }
}
export function rack(c,rules,s,t){
  const x=rules.rackX,top=-rules.rackTop,bottom=-rules.rackBottom
  const a=s.rack?s.angle:t*.032
  c.save()
  rect(c,x-21,top+4,25,bottom-top,gradient(c,x-21,0,x+4,0,'#1e2034','#755038','#26324a','#10233c'))
  for(let y=bottom-3;y>top;y-=rules.tooth*rules.reach) {
    line(c,'#da874b',1,x-20,y,x+2,y-26)
    rect(c,x-7,y-3,17,6,'#432f30');rect(c,x-6,y-3,16,1.6,'#ffe492')
    bolt(c,x+9,y,4.1);bolt(c,x-18,y,2.4)
  }
  for(let j=-1;j<2;j+=2)line(c,'#101a31',1.5,x-9*j-33,top+12,x-9*j-33,bottom-25)
  for(let y=top+23;y<bottom-28;y+=7)line(c,'#997343',.7,x-42,y,x-42,y+4)
  cog(c,x-30,top+33,25,-a,18,'#543f39','#ebb665')
  cog(c,x-28,bottom-34,30,a,18,'#503f41','#ac8655')
  for(let j=0;j<3;j++){
    let y=bottom-87-12*j
    line(c,'#fff0ab',1.8,x-15,y,x-9,y-4,x-3,y)
  }
  c.restore()
}
export function railway(c,b,s,t){
  const y=-b.low,l=b.left,r=b.right
  const on=s.ground>=0&&Math.abs(s.y-b.low)<55
  const whine=on&&!s.extension?.45:0
  for(const x of [l,r]){
    line(c,'#1c2338',4,x,y-17,x,y+30)
    line(c,'#c98048',1,x+1,y-17,x+1,y+30)
    circle(c,x,y,7,'#1f2b42','#d58d4b',2)
    bolt(c,x,y,4)
    circle(c,x,y-18,2.5,'#ffb245')
  }
  line(c,'#132039',5,l,y+1,r,y+1)
  line(c,'#ffbc57',2.5,l,y,r,y)
  for(let x=l+6;x<r-6;x+=12){
    line(c,'#936044',.85,x,y-1,x+3,y+1.5)
    if(whine&&Math.abs(s.x-x)<40)circle(c,x,y,1,'#ffea9a')
  }
  line(c,'#ffe496',.7,l,y-1,r,y-1)
  for(const x of [l+18,r-18])lamp(c,x,y+17,.53+Math.sin(t*2.2)*.17)
}
