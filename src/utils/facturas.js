export function obtenerRutaFactura(valor) {
  if (!valor) return null
  if (!(valor.startsWith('http://') || valor.startsWith('https://'))) return valor
  try {
    const pathname = new URL(valor).pathname
    const marcadores = ['/storage/v1/object/public/Facturas/', '/storage/v1/object/sign/Facturas/']
    const marcador = marcadores.find((item) => pathname.includes(item))
    if (!marcador) return null
    return decodeURIComponent(pathname.slice(pathname.indexOf(marcador) + marcador.length))
  } catch { return null }
}

export function normalizarGalones(valor) {
  if (typeof valor !== 'string' && typeof valor !== 'number') return null
  const texto = String(valor).trim()
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(texto)) return null
  const numero = Number(texto.replace(',', '.'))
  return Number.isFinite(numero) && numero > 0 && numero <= 1000 ? numero : null
}
