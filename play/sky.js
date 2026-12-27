import {arc,bolt,circle,clamp,cog,curve,glow,gradient,lamp,line,poly,range,rect,smooth,star,string,tau} from './art.js'

export function horizon(c,images,v,s,t,level,motion){
  const {w,h,camX,camY} = v
  const wide = Math.max(w*1.015,h*1.7)
  const x=clamp((w-wide)/2+(480-camX)*.48*motion,w-wide,-2)
  // The horizon is in the distance. The playable sea surface, piles and
  // reflections pass more quickly and are attached to the dock.
  const edge=h*.669+(camY-142)*.31
  const dawn=smooth(50,1590,level)
  const upper=smooth(860,1550,camY)
  const clouds=smooth(2265,2920,camY)
  const upperY=clamp((camY-1600)*.055,-48,48)
  const won=s.won>0
  rect(c,0,0,w,h,'#0b1f39')
  if(upper<1){
    const cutoff=774
    const y=edge-wide*.54
    // Keep the lighthouse in the opening composition even when the world is
    // narrower than the half-panorama. Extend the empty seaward margin.
    const lx=w*.5-365+(480-camX)*.86
    const ly=edge-wide*.096
    const tx=lx-wide*.058
    function tideBand(srcY,srcH,dstY,dstH,ripple=0){
      const left=tx+ripple
      if(left>0){
        c.save();c.translate(left+1,0);c.scale(-1,1)
        c.drawImage(images.tide,0,srcY,49,srcH,0,dstY,left+2,dstH)
        c.restore()
      }
      c.drawImage(images.tide,0,srcY,1672,srcH,left,dstY,wide,dstH)
    }
    if(y>0)rect(c,0,0,w,y+1,gradient(c,0,0,0,y,'#0d1937','#082345'))
    tideBand(0,cutoff,y,wide*.54+.5)
    if(edge<h+1){
      const depth=h-edge+2
      const pieces=motion?Math.min(45,Math.ceil(depth/3)):1
      for(let i=0;i<pieces;i++){
        const f=i/pieces
        const ripple=motion*(.6+f*2.2)*Math.sin(t*1.89+i*.87)
        tideBand(cutoff+f*165,165/pieces+.1,edge+f*depth,depth/pieces+1,ripple)
      }
      rect(c,0,edge,w,depth,gradient(c,0,edge,0,h,'#06284200','#08233c8a','#03192ec2'))
      for(let j=0;j<58;j++){
        const f=range(j,5)
        const u=range(j,45)*w+Math.cos(t*.4+j*11)*5
        const bright=range(j,15)
        const yy=edge+depth*f
        line(c,bright<.85?'#80cad44a':'#ffda8f61',.62+f*.6,u,yy,u+3+Math.sin(t*1.7+j)*2+range(j,3)*17,yy)
      }
    }
    const beam=.09+.34*Math.cos(t*.53)*motion
    c.save();c.translate(lx,ly);c.rotate(beam)
    c.globalAlpha=.32*(1-dawn*.86)
    poly(c,gradient(c,0,0,518,0,'#ffe9a7','#ffeab25c','#fff4d000'),0,-2,518,-38,518,37,0,2)
    c.restore()
    const wink=.62+.22*Math.cos(t*2.3)
    glow(c,lx,ly,53,'#ffd37399',wink*(1-.8*dawn))
    glow(c,lx,ly,11,'#ffde8eec',wink)
    circle(c,lx,ly,1.55,'#fff5cb')
    // Gold bounced off the harbour, with a soft Fresnel-like falloff.
    for(let j=0;j<23;j++){
      const yy=edge+(j/23)*(h-edge)
      const ww=6+Math.cos(j*17.1+t*2.8)*5+j*.5
      if(yy>h||yy<edge)continue
      line(c,'#ffd37783',1.1,lx-ww,yy,lx+ww*.68,yy)
    }
  }
  if(upper>0 && clouds<1){
    c.save();c.globalAlpha=upper
    c.drawImage(images.roofs,x,-h*.1+upperY*motion,wide,h*1.2)
    c.restore()
  }
  if(clouds>0){
    c.save();c.globalAlpha=clouds
    c.drawImage(images.aerie,x,-h*.11+clamp((camY-3200)*.05,-44,44)*motion,wide,h*1.22)
    c.restore()
  }
  // A band of sea mist softens the change between distant plates.
  const mist=Math.max(upper*(1-upper),clouds*(1-clouds))
  if(mist>.005){
    c.save()
    c.globalAlpha=mist*.95
    rect(c,0,0,w,h,gradient(c,0,0,0,h,'#182751','#5873a4','#edb4a3','#486397'))
    c.restore()
  }
  if(dawn<1)rect(c,0,0,w,h,'rgba(6,17,49,'+(.15*(1-dawn))+')')
  if(clouds>0)rect(c,0,0,w,h,'rgba(64,23,62,'+(.08*clouds)+')')
  if(won)glow(c,w/2,h*.49,w*.8,'#ffcb77bb')
  for(let i=0;i<49;i++){
    const sx=range(i,102)*w,sy=range(i,4)*h*.55
    const strength=.28+.32*Math.sin(i*37+t*1.7)
    if(strength>.12){
      c.globalAlpha=strength
      star(c,sx,sy,.7+range(i,13)*2.7,'#fff0c1')
    }
  }
  c.globalAlpha=1
  // Free birds far behind the moving city.
  for(let i=0;i<(motion?6:0);i++){
    const bx=((t*15+range(i,6)*110+i*45)%(w+360))-150
    const by=h*.33+Math.cos(i+1.2)*15+Math.cos(t*.38+i)*7
    const lift=Math.sin(t*4+i)*1.7
    const col=clouds>.26?'#44385199':'#121f3daa'
    curve(c,col,.85,bx-6,by-1+lift,bx-2,by-3,bx,by)
    curve(c,col,.85,bx,by,bx+3,by-3,bx+7,by-1+lift)
  }
}

export function orrery(c,y,level,t){
  c.save()
  c.translate(480,-y)
  c.globalAlpha*=.34
  const az=t*.015+level*.0006
  c.rotate(az)
  for(let i=0;i<4;i++){
    const r=196+22*i
    circle(c,0,0,r,null,'#62445a',i===2?6:1.15)
    if(i===1)circle(c,0,0,r-5,null,'#eed3a7',1)
  }
  for(let i=0;i<72;i++){
    c.rotate(tau/72)
    const big=i%6===0
    line(c,'#5a455b',big?2.8:.9,0,-224,0,-(big?258:231))
    if(big){
      circle(c,0,-240,7,'#c79767','#674154',2)
      star(c,0,-186,7,'#684e5f')
    }
  }
  c.rotate(-az*2)
  for(let i=0;i<3;i++){
    const angle=i*2.12+az*(1+i*.5),r=164-32*i
    circle(c,0,0,r,null,'#733f4b',1)
    circle(c,Math.sin(angle)*r,Math.cos(angle)*r,i*4+6,'#79657b','#f3bb78',1.6)
  }
  circle(c,0,0,28,'#664453','#ffd886',2)
  circle(c,0,0,46,null,'#693c48',1)
  star(c,0,0,18,'#ffe4b6')
  c.restore()
}
export function dome(c,level,t,crown){
  c.save();c.translate(480,-3917)
  const outer='#25324c',brass='#b17a54'
  c.globalAlpha=.91
  c.drawImage(crown,-253,-266,506,338)
  c.globalAlpha=.68
  for(const dir of [-1,1]){
    c.save();c.scale(dir,1)
    rect(c,201,58,29,496,gradient(c,201,0,230,0,'#172139','#58516c','#212444'))
    rect(c,204,64,2,472,brass)
    // Fluted piers end at the suspended pendulum above the final ledge.
    rect(c,197,540,37,8,outer)
    rect(c,197,541,37,2,brass)
    rect(c,194,547,43,9,outer)
    rect(c,194,548,43,2,brass)
    poly(c,outer,196,556,234,556,215,584)
    poly(c,brass,204,556,226,556,215,580)
    line(c,outer,2.4,215,576,215,613)
    circle(c,215,618,9,outer,brass,1.6)
    star(c,215,618,7,'#ffcc75')
    string(c,216,529,387,473,68,1.7,outer)
    string(c,216,529,480,516,75,1.1,outer)
    line(c,outer,8,146,92,213,126,222,19)
    line(c,brass,1,146,92,213,126,222,19)
    cog(c,146,92,39,dir*t*.2,21,'#473447','#b78255')
    cog(c,213,115,33,-dir*t*.27,18,'#40324a','#b97c5a')
    c.restore()
  }
  c.restore()
}
export function lock(c,s,rules,t){
  c.save();c.translate(rules.width*.5,-rules.sky)
  const set=s.socket&&s.aligned
  const gold=set?'#a5ffdc':'#ffcd68',ink='#1a2239'
  glow(c,0,0,118,set?'#9fffe0ac':'#ffda79a7',s.socket?.96:.7)
  circle(c,0,0,68,'#392c44',ink,2.5)
  circle(c,0,0,65,'#10243f','#d4a261',1.6)
  circle(c,0,0,59,null,'#784d43',3)
  circle(c,0,0,52,null,'#a46740',.9)
  for(let i=0;i<8;i++){
    poly(c,gold,-3.9,-20,-4,-45,0,-54,4,-45,3.9,-20)
    poly(c,'#060f24',-2.5,-20,-2.3,-43,0,-49,2.3,-43,2.5,-20)
    circle(c,0,-59,2.5,gold)
    c.save();c.rotate(tau/16)
    line(c,'#b2794b',1.1,0,-27,0,-38)
    star(c,0,-42,3.5,gold)
    c.restore();c.rotate(tau/8)
  }
  circle(c,0,0,22,'#071226',gold,1.6)
  circle(c,0,0,19.5,null,'#8a6750',.9)
  if(!s.socket)star(c,0,0,9+Math.sin(t*3)*2,gold)
  if(s.socket){
    // A projection of each retracted ray turns with the real rim.
    c.rotate(s.angle)
    for(let i=0;i<8;i++){
      line(c,set?'#baffdf':'#ff845d',2.3,0,-20,0,-48)
      circle(c,0,-48,2.2,set?'#f6ffd5':'#ffa280')
      c.rotate(tau/8)
    }
  }
  c.restore()
}
