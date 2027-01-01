// Integration smoke using a real HTTP server and the compiled Vite output.
// No browser/Supabase credentials are needed. Run after npm run build.
import assert from 'node:assert/strict'
import http from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
import { recoverChunkFailure, fetchLatestEntry, RECOVERY_KEY } from '../src/utils/chunkRecovery.js'
const files = await readdir(new URL('../dist/assets/',import.meta.url))
const current = files.find(f=>/^index-[\w-]+\.js$/.test(f))
const admin = files.find(f=>/^VistaAdmin-[\w-]+\.js$/.test(f))
assert.ok(current && admin)
const html = await readFile(new URL('../dist/index.html',import.meta.url),'utf8')
assert.ok(html.includes('/assets/'+current))
const oldEntry='/assets/index-DAFI-l5A.js'
assert.notEqual('/assets/'+current,oldEntry)
const calls=[]
const server=http.createServer(async(req,res)=>{
 const {pathname,searchParams}=new URL(req.url,'http://localhost')
 calls.push(req.url)
 if(pathname==='/'&&searchParams.has('__enerpetrol_version_check')){
  res.writeHead(200,{'Content-Type':'text/html'});return res.end(html)
 }
 if(pathname==='/assets/'+admin||pathname==='/assets/'+current){
  res.writeHead(200,{'Content-Type':'application/javascript'});return res.end(await readFile(new URL('../dist'+pathname,import.meta.url)))
 }
 res.writeHead(404,{'Content-Type':'text/plain'});res.end('not found')
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
try{
 const origin='http://127.0.0.1:'+server.address().port
 const stale=origin+'/assets/VistaAdmin-DaXPTzGO.js'
 assert.equal((await fetch(stale)).status,404)
 const data=new Map([['sb-auth-token','fixture-session']]);let reloads=0
 const opts={origin,currentEntry:oldEntry,storage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},reload:()=>reloads++,
 fetchLatest:()=>fetchLatestEntry({origin,fetcher:fetch,parseHtml:text=>({querySelectorAll:()=>[...text.matchAll(/<script[^>]*type="module"[^>]*src="([^"]+)"/g)].map(m=>({getAttribute:()=>m[1]}))})})}
 const error=new TypeError('Failed to fetch dynamically imported module: '+stale)
 assert.equal(await recoverChunkFailure(error,opts),'reloading')
 assert.equal(await recoverChunkFailure(error,opts),'guarded')
 assert.equal(reloads,1)
 assert.equal(data.get('sb-auth-token'),'fixture-session')
 assert.equal(JSON.parse(data.get(RECOVERY_KEY)).to,'/assets/'+current)
 assert.equal((await fetch(origin+'/assets/'+current)).status,200)
 assert.equal((await fetch(origin+'/assets/'+admin)).status,200)
 assert.equal(calls.filter(url=>url.includes('__enerpetrol_version_check')).length,1)
 console.log('PASS: stale admin 404 → real compiled HTML → one simulated reload → current entry and admin 200; session fixture preserved')
}finally{await new Promise(resolve=>server.close(resolve))}
