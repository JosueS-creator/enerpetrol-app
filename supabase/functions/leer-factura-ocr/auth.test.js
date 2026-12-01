import assert from 'node:assert/strict'
import test from 'node:test'
import { extraerTokenBearer } from './auth.js'

test('extrae el token de un bearer válido sin alterar el JWT', () => {
  assert.equal(extraerTokenBearer('Bearer eyJhbGciOiJIUzI1NiJ9.payload.signature'), 'eyJhbGciOiJIUzI1NiJ9.payload.signature')
  assert.equal(extraerTokenBearer('  bearer token-123  '), 'token-123')
})

test('rechaza encabezados ausentes, incompletos o con más de un token', () => {
  for (const header of ['', null, 'Basic token', 'Bearer', 'Bearer token extra']) {
    assert.equal(extraerTokenBearer(header), null)
  }
})
