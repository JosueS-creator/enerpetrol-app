import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const source = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')
const origin = 'https://enerpetrol.test'
const cacheName = 'enerpetrol-v87-performance'
function setup() {
  const handlers = {}
  const entries = new Map()
  const key = req => new URL(typeof req === 'string' ? req : req.url, origin).href
  const cache = name => {
    if (!entries.has(name)) entries.set(name, new Map())
    return {
      match: async req => entries.get(name).get(key(req)),
      put: async (req, value) => entries.get(name).set(key(req), value),
    }
  }
  const calls = []
  let responder = async () => response('fresh')
  const response = (body, type = 'text/html') => ({
    ok: true, type: 'basic', body, headers: new Headers({ 'content-type': type }),
    clone() { return this },
  })
  const caches = {
    open: async name => cache(name),
    keys: async () => [...entries.keys()],
    delete: async name => entries.delete(name),
    match: async (req, { cacheName: name } = {}) => entries.get(name)?.get(key(req)),
  }
  const self = {
    location: { origin },
    addEventListener: (name, fn) => { handlers[name] = fn },
    clients: { claim: async () => {} },
    skipWaiting() {},
  }
  vm.runInNewContext(source, { self, caches, URL, Request, fetch: async (req, options) => {
    calls.push({ req: key(req), options })
    return responder(req)
  } })
  const dispatch = (path, options = {}) => {
    let result
    const request = { url: new URL(path, origin).href, method: 'GET', mode: 'navigate', headers: new Headers(), ...options }
    handlers.fetch({ request, respondWith: p => { result = p } })
    return result
  }
  return { entries, cache, calls, dispatch, response, setResponder(fn) { responder = fn }, handlers }
}
test('navegación pública prioriza red y usa shell local al estar sin conexión', async () => {
  const h = setup()
  await h.cache(cacheName).put('/', h.response('old'))
  assert.equal((await h.dispatch('/')).body, 'fresh')
  assert.equal((await h.cache(cacheName).match('/')).body, 'fresh')
  h.setResponder(async () => { throw new Error('offline') })
  assert.equal((await h.dispatch('/')).body, 'fresh')
})
test('no almacena callbacks OAuth, APIs, operaciones de escritura ni peticiones autenticadas', async () => {
  const h = setup()
  await h.dispatch('/?code=example')
  assert.equal(h.entries.size, 0)
  assert.equal(h.dispatch('https://example.test/rest/v1/perfiles', { mode: 'cors' }), undefined)
  assert.equal(h.dispatch('/api/perfil', { mode: 'cors' }), undefined)
  assert.equal(h.dispatch('/assets/app-abcdefgh.js', { mode: 'cors', method: 'POST' }), undefined)
  assert.equal(h.dispatch('/assets/app-abcdefgh.js', { mode: 'cors', headers: new Headers({ authorization: 'test' }) }), undefined)
})
test('assets con hash reutilizan caché y no guardan HTML devuelto por error', async () => {
  const h = setup()
  h.setResponder(async () => h.response('js', 'application/javascript'))
  await h.dispatch('/assets/app-abcdefgh.js', { mode: 'cors' })
  assert.equal((await h.dispatch('/assets/app-abcdefgh.js', { mode: 'cors' })).body, 'js')
  assert.equal(h.calls.length, 1)
  h.setResponder(async () => h.response('html'))
  await h.dispatch('/assets/missing-abcdefgh.js', { mode: 'cors' })
  assert.equal(await h.cache(cacheName).match('/assets/missing-abcdefgh.js'), undefined)
})
test('activación conserva cachés ajenas y la versión inmediatamente anterior', async () => {
  const h = setup()
  for (const name of ['enerpetrol-v84', 'enerpetrol-v85', cacheName, 'other-app']) h.cache(name)
  let pending
  h.handlers.activate({ waitUntil(p) { pending = p } })
  await pending
  assert.deepEqual([...h.entries.keys()], ['enerpetrol-v85', cacheName, 'other-app'])
})
