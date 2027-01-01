import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RECOVERY_KEY, isChunkFailure, entryPath, readEntry, recoverChunkFailure, fetchLatestEntry } from '../src/utils/chunkRecovery.js'
const origin = 'https://enerpetrol.test'
const oldEntry = '/assets/index-DAFI-l5A.js'
const newEntry = '/assets/index-NEWbuild.js'
const chunkError = new TypeError('Failed to fetch dynamically imported module: https://enerpetrol.test/assets/VistaAdmin-DaXPTzGO.js')
function fixture(overrides = {}) {
  const data = new Map([['sb-auth-token', 'session-fixture'], ['form-draft', 'draft-fixture']])
  const calls = { fetch: 0, reload: 0 }
  const opts = { origin, currentEntry: oldEntry, now: () => 1000000,
    storage: { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v) },
    fetchLatest: async () => { calls.fetch++; return newEntry },
    reload: () => { calls.reload++ }, ...overrides }
  return { data, opts, calls }
}
test('reconoce el error exacto reportado y variantes, no errores de negocio', () => {
  assert.ok(isChunkFailure(chunkError))
  assert.ok(isChunkFailure(new Error('Importing a module script failed.')))
  assert.ok(isChunkFailure(new Error('error loading dynamically imported module')))
  assert.ok(isChunkFailure(new Error('Unable to preload CSS')))
  assert.ok(isChunkFailure(new Error('NetworkError'), true))
  assert.equal(isChunkFailure(new TypeError('Cannot read properties of undefined')), false)
  assert.equal(isChunkFailure(new Error('Failed to fetch')), false)
})
test('valida la entrada de Vite y rechaza otros orígenes, queries o rutas', () => {
  assert.equal(entryPath(origin + oldEntry, origin), oldEntry)
  for (const input of ['https://evil.test/assets/index-DAFI-l5A.js', '/assets/foo-DAFI-l5A.js', oldEntry+'?x=1', oldEntry+'#x', null]) assert.equal(entryPath(input,origin), null)
  const doc = { querySelectorAll: () => [{getAttribute:()=>'/src/main.jsx'}, {getAttribute:()=>oldEntry}] }
  assert.equal(readEntry(doc,origin), oldEntry)
})
test('nueva compilación confirmada: recarga una sola vez y conserva sesión y borrador persistido', async () => {
  const f = fixture()
  assert.equal(await recoverChunkFailure(chunkError,f.opts),'reloading')
  assert.deepEqual(f.calls,{fetch:1,reload:1})
  assert.equal(f.data.get('sb-auth-token'),'session-fixture')
  assert.equal(f.data.get('form-draft'),'draft-fixture')
  assert.deepEqual(JSON.parse(f.data.get(RECOVERY_KEY)),{from:oldEntry,to:newEntry,at:1000000})
  assert.equal(await recoverChunkFailure(chunkError,f.opts),'guarded')
  assert.equal(await recoverChunkFailure(chunkError,{...f.opts,currentEntry:newEntry}),'guarded')
  assert.deepEqual(f.calls,{fetch:1,reload:1})
})
test('dos fallos concurrentes no producen dos recargas', async () => {
  const f = fixture()
  const results=await Promise.all([recoverChunkFailure(chunkError,f.opts),recoverChunkFailure(chunkError,f.opts)])
  assert.deepEqual(results.sort(),['guarded','reloading'])
  assert.equal(f.calls.reload,1)
})
test('misma versión, offline, fallo genérico o verificación inválida: no recarga', async () => {
  const f=fixture()
  assert.equal(await recoverChunkFailure(chunkError,{...f.opts,fetchLatest:async()=>oldEntry}),'same-version')
  assert.equal(await recoverChunkFailure(chunkError,{...f.opts,online:false}),'offline')
  assert.equal(await recoverChunkFailure(new Error('render'),f.opts),'not-chunk')
  assert.equal(await recoverChunkFailure(chunkError,{...f.opts,fetchLatest:async()=>null}),'unavailable')
  assert.equal(await recoverChunkFailure(chunkError,{...f.opts,fetchLatest:async()=>{throw Error('network')}}),'unavailable')
  assert.equal(f.calls.reload,0)
  assert.equal(f.data.has(RECOVERY_KEY),false)
})
test('almacenamiento ausente, corrupto o no escribible no permite recarga automática', async () => {
  const f=fixture()
  assert.equal(await recoverChunkFailure(chunkError,{...f.opts,storage:null}),'unavailable')
  assert.equal(await recoverChunkFailure(chunkError,{...f.opts,storage:{getItem:()=>'{bad',setItem:()=>{}}}),'unavailable')
  assert.equal(await recoverChunkFailure(chunkError,{...f.opts,storage:{getItem:()=>null,setItem:()=>{throw Error('quota')}}}),'unavailable')
  assert.equal(await recoverChunkFailure(chunkError,{...f.opts,storage:{getItem:()=>null,setItem:()=>{}}}),'unavailable')
  assert.equal(f.calls.reload,0)
})
test('permite una actualización futura, no repite el mismo par de hashes',async()=>{
 const f=fixture();await recoverChunkFailure(chunkError,f.opts)
 assert.equal(await recoverChunkFailure(chunkError,{...f.opts,now:()=>2000000}),'guarded')
 assert.equal(await recoverChunkFailure(chunkError,{...f.opts,now:()=>2000000,currentEntry:newEntry,fetchLatest:async()=>'/assets/index-FUTURE01.js'}),'reloading')
 assert.equal(f.calls.reload,2)
})
test('verifica HTML en red con cache bust, no-store, sin redirecciones', async()=>{
 let seen
 const response={ok:true,headers:new Headers({'content-type':'text/html'}),text:async()=>'<html>new</html>'}
 const opts={origin,now:()=>1234,fetcher:async (url,init)=>{seen={url,init};return response},parseHtml:()=>({querySelectorAll:()=>[{getAttribute:()=>newEntry}]})}
 assert.equal(await fetchLatestEntry(opts),newEntry)
 assert.equal(seen.url,origin+'/?__enerpetrol_version_check=1234')
 assert.equal(seen.init.cache,'no-store');assert.equal(seen.init.redirect,'error')
 assert.equal(await fetchLatestEntry({...opts,fetcher:async()=>({...response,ok:false})}),null)
 assert.equal(await fetchLatestEntry({...opts,fetcher:async()=>({...response,headers:new Headers({'content-type':'application/javascript'})})}),null)
 assert.equal(await fetchLatestEntry({...opts,fetcher:async()=>new Promise(()=>{}),timeout:5}),null)
 assert.equal(await fetchLatestEntry({...opts,fetcher:async()=>({...response,text:()=>new Promise(()=>{})}),timeout:5}),null)
})
