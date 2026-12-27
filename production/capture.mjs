// Run from the repository root. The edit is a single playthrough. Drive the
// shipped controls to get there, then crop the real canvas in the film only.
import {once} from 'node:events'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {serve} from '../scripts/serve.mjs'
import {launch,client,route} from '../tests/browser/client.mjs'
import {foley} from '../public/play/sound.js'
import {total,fps,shot} from './cuts.mjs'

const media='public/media/'
const work='.report/film/'
const stills=process.argv.includes('--stills')
const samples=process.argv.includes('--samples')
const w=1920,h=1080
mkdirSync(work,{recursive:true})

const {url,server}=await serve()
const browser=await launch()

async function cards(){
  const page=await browser.newPage({viewport:{width:1600,height:900}})
  await page.route('**/card.html',r=>r.fulfill({contentType:'text/html',body:readFileSync('production/card.html')}))
  await page.goto(url+'card.html')
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path:media+'cover.jpg',quality:94})
  await page.setViewportSize({width:1200,height:630})
  await page.screenshot({path:media+'social.jpg',quality:94})
  await page.setViewportSize({width:w,height:h})
  await page.evaluate(()=>{
    document.body.className='film'
    document.querySelector('#desc').textContent='Play free in your browser'
  })
  await page.screenshot({path:work+'finish.jpg',quality:98})
  await page.close()
}

function encoder(){
  const child=spawn('ffmpeg',['-v','warning','-hide_banner','-y',
    '-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0',
    '-an','-c:v','libx264','-threads','5','-preset','medium','-crf','17',
    '-maxrate','10M','-bufsize','18M','-pix_fmt','yuv420p',
    '-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
    '-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709',
    '-g','60','-movflags','+faststart',work+'cut.mp4'],{stdio:['pipe','ignore','inherit']})
  return child
}
async function setup(c){
  await c.click('settings')
  await c.click('#settings input[name=captions]')
  await c.click('#settings input[name=hints]')
  await c.click('back')
  await c.begin()
  await c.page.route('**/end.jpg',r=>r.fulfill({contentType:'image/jpeg',body:readFileSync(work+'finish.jpg')}))
  await c.page.evaluate(async ({w,h})=>{
    const finish=new Image()
    finish.src='../end.jpg'
    await finish.decode()
    const film=document.createElement('canvas')
    film.width=w;film.height=h
    const ctx=film.getContext('2d',{alpha:false})
    ctx.imageSmoothingQuality='high'
    const src=document.querySelector('#city')
    const bound=x=>Math.min(1,Math.max(0,x))
    const ease=x=>bound(x)**2*(3-2*bound(x))
    const legend=(turn,held)=>{
      const y=941,ink='#10182b'
      ctx.save()
      ctx.translate(0,y)
      ctx.shadowColor='#0008';ctx.shadowBlur=16
      ctx.fillStyle='#08172de7'
      ctx.beginPath();ctx.roundRect(663,-35,594,88,9);ctx.fill()
      ctx.shadowBlur=0
      ctx.textAlign='center';ctx.textBaseline='middle'
      const key=(x,text,width,on)=>{
        ctx.fillStyle=on?'#ffdb82':'#0f2442'
        ctx.strokeStyle=on?'#fff6dc':'#eebc72'
        ctx.lineWidth=1.6
        ctx.beginPath();ctx.roundRect(x-width/2,-17,width,51,6);ctx.fill();ctx.stroke()
        ctx.fillStyle=on?ink:'#ffe5aa'
        ctx.font='680 24px "DM Sans"'
        ctx.fillText(text,x,10)
      }
      key(721,'A',51,turn<0);key(782,'D',51,turn>0);key(1016,'Space',118,held)
      ctx.fillStyle='#fff1d0';ctx.font='540 28px "DM Sans"'
      ctx.fillText('Roll',858,10);ctx.fillText('Extend',1153,10)
      ctx.restore()
    }
    window.frameJpeg=({x,y,zoom,at,turn,held})=>{
      if(at<43.6){
        const sw=src.width/zoom,sh=src.height/zoom
        const sx=Math.max(0,Math.min(src.width-sw,src.width*x-sw*.5))
        const sy=Math.max(0,Math.min(src.height-sh,src.height*y-sh*.5))
        ctx.drawImage(src,sx,sy,sw,sh,0,0,w,h)
      }
      if(at<.43){
        ctx.fillStyle='rgba(3,14,33,'+(1-ease(at/.43))+')'
        ctx.fillRect(0,0,w,h)
      }
      if(at>8&&at<18.17){
        ctx.globalAlpha=ease((at-8)*3.4)*ease((18.17-at)*3.4)
        legend(turn,held)
        ctx.globalAlpha=1
      }
      if(at>43.08){
        ctx.globalAlpha=ease((at-43.08)/.52)
        ctx.drawImage(finish,0,0,w,h)
        ctx.globalAlpha=1
      }
      if(at>47.25){
        ctx.fillStyle='rgba(3,14,33,'+ease((at-47.25)/.7)+')'
        ctx.fillRect(0,0,w,h)
      }
      return film.toDataURL('image/jpeg',.966).split(',')[1]
    }
  },{w,h})
}

async function capture(){
  const c=await client(browser,url,{width:w,height:h})
  await setup(c)
  const keys=route('shutters')
  let tick=0,segment=0,remaining=keys[0][0],turn=0,held=false
  async function advance(target){
    while(tick<target&&segment<keys.length){
      const n=Math.min(remaining,target-tick)
      ;[,turn,held]=keys[segment]
      await c.send(turn,held)
      await c.frames(n,4)
      remaining-=n;tick+=n
      if(!remaining)remaining=keys[++segment]?.[0]||0
    }
    if(tick<target){
      await c.frames(target-tick,4)
      tick=target
    }
  }
  if(stills){
    for(const [target,name] of [[284,'market'],[978,'lift'],[2000,'commute'],[3968,'orrery'],[5195,'observatory'],[11120,'catch']]){
      await advance(target)
      assert.equal((await c.state()).ticks,target)
      await c.page.screenshot({path:media+name+'.jpg',quality:94})
      if(name==='orrery')writeFileSync(media+'poster.jpg',Buffer.from(await c.page.evaluate(()=>window.frameJpeg({x:.5,y:.5,zoom:1,at:20})),'base64'))
    }
    await c.close()
    return
  }
  const encode=samples?null:encoder()
  const done=encode?once(encode,'close'):null
  const times=[]
  for(let frame=0;frame<total;frame++){
    const s=shot(frame)
    const before=tick
    await advance(s.tick)
    if(tick-before<=20)times.push({before,tick,frame})
    if(samples&&frame%15!==0)continue
    const jpeg=await c.page.evaluate(pars=>window.frameJpeg(pars),{...s,turn,held})
    const bytes=Buffer.from(jpeg,'base64')
    if(encode){
      if(!encode.stdin.write(bytes))await once(encode.stdin,'drain')
    }else writeFileSync(work+'shot-'+String(frame/15).padStart(3,'0')+'.jpg',bytes)
    if(frame%150===0)console.log('Film',frame/fps,'s · game tick',s.tick)
  }
  const end=await c.state()
  assert.equal(end.won,1)
  assert.equal(end.calls,12059)
  assert.equal(end.deepest,3968)
  assert.equal(end.catches,1)
  assert.deepEqual(c.errors,[])
  const events=await c.page.evaluate(()=>window.observer.events)
  const sounds=[]
  for(const event of events){
    const at=times.find(t=>event.ticks>t.before&&event.ticks<=t.tick)
    if(at&&foley(event))sounds.push([at.frame/fps,...foley(event)])
  }
  writeFileSync(work+'events.json',JSON.stringify(sounds,null,2)+'\n')
  if(encode){
    encode.stdin.end()
    const [code]=await done
    if(code)throw Error('The film encoder stopped, code '+code)
  }
  console.log('From '+end.calls+' Blood steps, '+sounds.length+' foley cues.')
  await c.close()
}

try{
  await cards()
  await capture()
}finally{await browser.close();server.close()}
