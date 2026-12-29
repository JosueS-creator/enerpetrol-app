function coordenada(valor, limite) {
  if (valor === null || valor === undefined || String(valor).trim() === '') return null
  const numero = Number(valor)
  return Number.isFinite(numero) && Math.abs(numero) <= limite ? numero : null
}

export function coordenadasValidas(estacion) {
  const lat = coordenada(estacion?.lat, 90)
  const lng = coordenada(estacion?.lng, 180)
  return lat === null || lng === null ? null : { lat, lng }
}

export function estacionMasCercana(estaciones, ubicacion) {
  const origen = coordenadasValidas(ubicacion)
  if (!origen) return null
  const rad = n => n * Math.PI / 180
  let cercana = null
  for (const estacion of estaciones || []) {
    const destino = coordenadasValidas(estacion)
    if (!destino) continue
    const dLat = rad(destino.lat - origen.lat)
    const dLng = rad(destino.lng - origen.lng)
    const x = Math.min(1, Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(origen.lat)) * Math.cos(rad(destino.lat)) * Math.sin(dLng / 2) ** 2)
    const distancia = 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))
    if (!cercana || distancia < cercana.distancia) cercana = { ...estacion, distancia }
  }
  return cercana
}
