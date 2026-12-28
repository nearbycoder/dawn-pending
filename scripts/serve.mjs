import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,sep,extname} from 'node:path'

const root = fileURLToPath(new URL('../public/',import.meta.url))
const types = {'.txt':'text/plain; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.mp4':'video/mp4','.vtt':'text/vtt','.mp3':'audio/mpeg','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.wasm':'application/wasm','.woff2':'font/woff2','.json':'application/json'}
export function serve(port=0) {
  const server=createServer(async (req,res)=>{
    try {
      let key=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/(dawn-pending\/)?/,'')
      let path=resolve(root,key)
      if(!(path+sep).startsWith(root))throw Error('outside root')
      if((await stat(path)).isDirectory()) {
        if(!req.url.split('?')[0].endsWith('/')){
          res.writeHead(302,{Location:req.url.split('?')[0]+'/'}).end()
          return
        }
        path+='/index.html'
      }
      const data=await readFile(path)
      res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream')
      res.setHeader('Access-Control-Allow-Origin','*')
      res.setHeader('Accept-Ranges','bytes')
      const range=/^bytes=(\d+)-(\d*)/.exec(req.headers.range||'')
      if(range){
        const start=Number(range[1]),end=Math.min(data.length-1,range[2]?Number(range[2]):data.length-1)
        if(start>end){res.writeHead(416).end();return}
        res.writeHead(206,{'Content-Range':'bytes '+start+'-'+end+'/'+data.length,'Content-Length':end-start+1})
        res.end(data.subarray(start,end+1))
      }else{res.setHeader('Content-Length',data.length);res.end(data)}
    }catch{res.writeHead(404).end('Not found')}
  })
  return new Promise(resolve=>server.listen(port,'127.0.0.1',()=>resolve({url:'http://127.0.0.1:'+server.address().port+'/dawn-pending/',server})))
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log((await serve(Number(process.env.PORT)||4762)).url)
