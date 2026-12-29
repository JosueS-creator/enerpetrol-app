import React, { memo, useEffect, useRef, useState } from 'react'

// La animación actualiza únicamente el texto del saldo, no toda la pantalla.
function SaldoAnimado({ valor, error, onRetry }) {
  const objetivo = valor == null ? null : Math.max(0, Math.floor(Number(valor) || 0))
  const [visible, setVisible] = useState(0)
  const ultimo = useRef(0)
  useEffect(() => {
    if (objetivo === null) return undefined
    const desde = ultimo.current
    if (desde === objetivo || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ultimo.current = objetivo
      setVisible(objetivo)
      return undefined
    }
    const inicio = performance.now()
    let raf
    let anterior = 0
    const animar = ahora => {
      const progreso = Math.min(1, (ahora - inicio) / 650)
      if (ahora - anterior >= 33 || progreso === 1) {
        const siguiente = Math.round(desde + (objetivo - desde) * (1 - (1 - progreso) ** 3))
        if (siguiente !== ultimo.current) {
          ultimo.current = siguiente
          setVisible(siguiente)
        }
        anterior = ahora
      }
      if (progreso < 1) raf = requestAnimationFrame(animar)
    }
    raf = requestAnimationFrame(animar)
    return () => cancelAnimationFrame(raf)
  }, [objetivo])
  return (
    <>
      <p style={{ fontSize: 30, lineHeight: 1.1, fontWeight: 800 }} aria-label="Saldo de Enermonedas">
        {objetivo === null ? '—' : visible.toLocaleString('es-HN')}
      </p>
      {error && <button onClick={onRetry} style={{ background: 'none', color: '#fff', fontSize: 11, textDecoration: 'underline', border: 0, padding: 0 }}>{objetivo === null ? 'Reintentar saldo' : 'Saldo sin actualizar · Reintentar'}</button>}
    </>
  )
}
export default memo(SaldoAnimado)
