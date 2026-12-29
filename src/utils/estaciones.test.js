import { test } from 'node:test'
import assert from 'node:assert/strict'
import { coordenadasValidas, estacionMasCercana } from './estaciones.js'

test('descarta coordenadas nulas, vacías y fuera de rango', () => {
  for (const estacion of [{ lat: null, lng: null }, { lat: '', lng: '' }, { lat: 91, lng: 0 }, { lat: 0, lng: -181 }]) {
    assert.equal(coordenadasValidas(estacion), null)
  }
  assert.deepEqual(coordenadasValidas({ lat: '14.1', lng: '-87.2' }), { lat: 14.1, lng: -87.2 })
})

test('selecciona la estación más cercana y conserva modalidad real', () => {
  const resultado = estacionMasCercana([
    { id: 1, lat: 15.5, lng: -88.0, modalidad_tarjeta: 'fisica' },
    { id: 2, lat: 14.09, lng: -87.2, modalidad_tarjeta: 'digital' },
    { id: 3, lat: null, lng: null },
  ], { lat: 14.08, lng: -87.2 })
  assert.equal(resultado.id, 2)
  assert.equal(resultado.modalidad_tarjeta, 'digital')
  assert.ok(resultado.distancia > 1 && resultado.distancia < 2)
  assert.equal(estacionMasCercana([], { lat: 14, lng: -87 }), null)
  assert.equal(estacionMasCercana([{ lat: 14, lng: -87 }], null), null)
})
