import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizarGalones, obtenerRutaFactura } from './facturas.js'

test('acepta cantidades positivas hasta el límite permitido', () => {
  assert.equal(normalizarGalones('20.50'), 20.5)
  assert.equal(normalizarGalones('9,67'), 9.67)
  assert.equal(normalizarGalones(1000), 1000)
})

test('rechaza cantidades vacías, inválidas, no positivas o fuera del límite', () => {
  for (const value of ['', '0', '-1', '1000.01', '1e3', '1.234', null, Infinity]) {
    assert.equal(normalizarGalones(value), null)
  }
})

test('resuelve rutas del bucket privado y URLs públicas antiguas', () => {
  assert.equal(obtenerRutaFactura('user/receipt.jpg'), 'user/receipt.jpg')
  assert.equal(obtenerRutaFactura('https://example.supabase.co/storage/v1/object/sign/Facturas/user%2Freceipt.jpg?token=secret'), 'user/receipt.jpg')
  assert.equal(obtenerRutaFactura('https://example.supabase.co/storage/v1/object/public/Facturas/user%2Freceipt.jpg'), 'user/receipt.jpg')
  assert.equal(obtenerRutaFactura('https://example.supabase.co/storage/v1/object/public/Other/x.jpg'), null)
})
