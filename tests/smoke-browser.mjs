import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'], headless: true })
const base = process.env.TEST_APP_URL || 'http://127.0.0.1:4173'
const uid='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const user={id:uid,email:'test@example.invalid',aud:'authenticated',role:'authenticated',created_at:'2026-01-01T00:00:00Z',app_metadata:{provider:'email'},user_metadata:{},identities:[]}
const exp=Math.floor(Date.now()/1000)+3600
const token=[{alg:'HS256',typ:'JWT'},{sub:uid,aud:'authenticated',role:'authenticated',exp,iat:exp-3600}].map(v=>Buffer.from(JSON.stringify(v)).toString('base64url')).join('.')+'.test'
const session={access_token:token,refresh_token:'fixture-only',token_type:'bearer',expires_in:3600,expires_at:exp,user}
const perfil={id:uid,rol:'cliente',nombre:'Cliente prueba',ciudad:'Tegucigalpa',numero_tarjeta:'ENP-TEST-0001',galones_acumulados:24,galones_mes_actual:5,empresa_id:null}
const station={id:1,nombre:'Gasolinera de prueba',ciudad:'Tegucigalpa',direccion:'Prueba',lat:14.08,lng:-87.20,descuento:2,modalidad_tarjeta:'digital',activa:true,acumula_puntos:true}
const errors=[]
// Los datos son ficticios: ninguna consulta llega a Supabase real.
const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,geolocation:{latitude:14.081,longitude:-87.201},permissions:['geolocation'],serviceWorkers:'block'})
const requests=[]
await context.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url())
  if(url.origin===base) {requests.push(url.pathname);return route.continue()}
  if(url.hostname==='toyqwvyzdjvfomfomwdl.supabase.co'){
    const table=url.pathname.split('/').at(-1)
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'*'}})
    requests.push('api:'+table+':'+req.method())
    assert.equal(req.method(),'GET','No real mutations; smoke test is read-only')
    let data=table==='perfiles'?perfil:table==='estaciones'?[station]:table==='banners'?null:table==='user'?user:[]
    return route.fulfill({json:data,headers:{'access-control-allow-origin':'*','access-control-expose-headers':'content-range'}})
  }
  if(url.hostname.endsWith('tile.openstreetmap.org')) return route.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=','base64')})
  return route.abort()
})
await context.addInitScript(({ session })=> {
  localStorage.setItem('sb-toyqwvyzdjvfomfomwdl-auth-token',JSON.stringify(session))
  // Simula el caso de una PWA cuyo service worker aún no está listo.
  if ('serviceWorker' in navigator) Object.defineProperty(navigator.serviceWorker,'ready',{value:new Promise(()=>{})})
}, {session})
const page=await context.newPage()
page.on('pageerror',e=>errors.push(e.message))
await page.goto(base,{waitUntil:'domcontentloaded'})
await page.getByRole('heading',{name:'¡Hola, Cliente prueba!'}).waitFor({timeout:10000})
await page.getByText('Gasolinera de prueba',{exact:true}).waitFor({timeout:10000})
await page.waitForFunction(() => document.querySelector('[aria-label="Saldo de Enermonedas"]')?.textContent === '24', undefined, { timeout: 5000 })
assert.equal(requests.filter(r=>r==='api:perfiles:GET').length,1,'una consulta del perfil durante arranque')
assert.ok(!requests.some(r=>r.includes('logo-enerpetrol')||r.includes('PantallaBienvenida')||r.includes('Onboarding')))
assert.ok(!requests.some(r=>r.includes('/xlsx-')))
console.log('PASS: sesión restaurada, inicio, saldo, GPS, tarjeta y una consulta de perfil')
await page.getByRole('button',{name:'Mapa',exact:true}).click()
await page.locator('.leaflet-container').waitFor({timeout:10000})
await page.locator('.leaflet-marker-icon').first().waitFor({timeout:10000})
console.log('PASS: mapa local con marcador')
await page.getByRole('button',{name:'Mi tarjeta',exact:true}).click()
await page.getByRole('heading',{name:'Mi tarjeta digital'}).waitFor()
await page.getByText('ENP-TEST-0001',{exact:true}).first().waitFor()
console.log('PASS: tarjeta digital')
await page.getByRole('button',{name:'Enermonedas',exact:true}).click()
await page.getByText('Tus Enermonedas',{exact:true}).waitFor()
console.log('PASS: enermonedas')
await page.getByRole('button',{name:'Inicio',exact:true}).click()
await page.getByRole('button',{name:/Sube tu factura/}).click()
await page.getByText('Cámara',{exact:true}).waitFor({timeout:10000})
assert.ok(!requests.some(r=>r.includes('/xlsx-')))
assert.deepEqual(errors,[])
console.log('PASS: acceso a carga de factura sin service worker listo; XLSX no se carga')
await context.close()
const anon=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})
const ap=await anon.newPage()
await anon.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort())
await ap.goto(base)
await ap.getByRole('button',{name:'Comenzar'}).click()
await ap.getByRole('button',{name:'Omitir'}).click()
await ap.getByRole('button',{name:'Entrar',exact:true}).waitFor({timeout:10000})
console.log('PASS: bienvenida, onboarding e inicio de sesión para visitantes nuevos')
await browser.close()
