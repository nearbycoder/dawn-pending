// Compare every release file with a local server or an actual deployment.
// No credentials, local caches or generated manifest are required.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {extname,relative,resolve} from 'node:path'
import {serve} from './serve.mjs'

const root=resolve('public')
const files=readdirSync(root,{withFileTypes:true,recursive:true})
  .filter(item=>item.isFile()&&!item.name.startsWith('.'))
  .map(item=>relative(root,resolve(item.parentPath,item.name)).replaceAll('\\','/')).sort()
const local=process.env.BASE_URL?null:await serve()
const base=process.env.BASE_URL||local.url
const official='https://nearbycoder.github.io/dawn-pending/'
const sha=data=>createHash('sha256').update(data).digest('hex')
const cors=new Set(['audio/breakfast.mp3','media/cover.jpg','trailer.mp4','trailer-small.mp4','trailer.en.vtt','play/dawn.wasm'])
const mime={'.mp4':'video/mp4','.vtt':'text/vtt','.wasm':'application/wasm','.mp3':'audio/mpeg','.html':'text/html','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'}
let bytes=0,links=0,head=0

function references(file,source){
  const relativeURL=new URL(file,official)
  for(const m of source.matchAll(/\b(?:src|href|poster|content)="([^"]+)"|url\(['"]?([^'")]+)['"]?\)/g)){
    const raw=m[1]||m[2]
    if(m[0].startsWith('content=')&&!raw.startsWith(official))continue
    const url=new URL(raw,relativeURL)
    if(url.origin!==relativeURL.origin)continue
    assert.ok(url.href.startsWith(official),'Path outside project at '+raw)
    const path=url.pathname.slice(new URL(official).pathname.length)
    const dest=path.endsWith('/')||!path?path+'index.html':path
    assert.ok(files.includes(dest),file+' references missing '+dest)
    if(url.hash){
      const text=readFileSync(resolve(root,dest),'utf8')
      assert.ok(text.includes('id="'+url.hash.slice(1)+'"'),file+' references missing '+dest+url.hash)
    }
    links++
  }
}

async function verify(file){
  const path=resolve(root,file)
  const disk=readFileSync(path)
  const ext=extname(file)
  if(ext==='.html'||ext==='.css')references(file,disk.toString())
  const url=new URL(file.replace(/index\.html$/,''),base)
  const r=await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(60000)})
  assert.equal(r.status,200,url.href)
  const header=key=>r.headers.get(key)
  const type=header('content-type')?.split(';')[0]
  // Pages serves MP3s as audio/mp3. Local and other servers use audio/mpeg.
  if(ext==='.mp3')assert.ok([mime[ext],'audio/mp3'].includes(type),file+' MIME type '+type)
  else if(mime[ext])assert.equal(type,mime[ext],file+' MIME type')
  if(ext==='.js')assert.match(header('content-type'),/javascript/)
  if(cors.has(file))assert.equal(header('access-control-allow-origin'),'*',file+' CORS')
  if(file==='play/index.html'){
    assert.ok(!header('x-frame-options'),'Frame blocking header set')
    assert.doesNotMatch(header('content-security-policy')||'',/frame-ancestors\s+'(?:none|self)'/)
  }
  const response=new Uint8Array(await r.arrayBuffer())
  assert.equal(sha(response),sha(disk),file+' digest')
  bytes+=response.length
  if(cors.has(file))console.log(file,sha(response))
}
async function worker(){
  while(head<files.length)await verify(files[head++])
}
try{
  assert.ok(base.endsWith('/'),'BASE_URL needs its trailing slash')
  await Promise.all(Array.from({length:4},worker))
  console.log('Verified '+files.length+' files ('+bytes+' bytes) and '+links+' internal links at '+base)
}finally{local?.server.close()}
