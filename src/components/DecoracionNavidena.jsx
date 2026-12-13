import React, { useEffect, useState } from 'react'

// Temporada navideña en horario de Honduras (UTC-6):
// activa del 1 al 25 de diciembre de 2026 y desaparece el 25 de diciembre a las 11:59 p. m.
const INICIO_NAVIDAD = Date.UTC(2026, 11, 1, 6, 0, 0)
const FIN_NAVIDAD = Date.UTC(2026, 11, 26, 5, 59, 0)

export default function DecoracionNavidena() {
  const [activa, setActiva] = useState(() => {
    const ahora = Date.now()
    return ahora >= INICIO_NAVIDAD && ahora < FIN_NAVIDAD
  })

  useEffect(() => {
    const restante = FIN_NAVIDAD - Date.now()
    if (restante <= 0) {
      setActiva(false)
      return undefined
    }
    const temporizador = window.setTimeout(() => setActiva(false), restante)
    return () => window.clearTimeout(temporizador)
  }, [])

  if (!activa) return null

  return (
    <>
      <style>{`
        @keyframes epSnowFall {
          0% { transform: translate3d(0,-24px,0) rotate(0deg); opacity: 0; }
          12% { opacity: .82; }
          88% { opacity: .72; }
          100% { transform: translate3d(22px,110vh,0) rotate(250deg); opacity: 0; }
        }
        .ep-xmas-snow { position:absolute; top:-28px; color:rgba(255,255,255,.82); text-shadow:0 1px 8px rgba(255,255,255,.35); animation:epSnowFall linear infinite; user-select:none; }
        .ep-xmas-lights { position:absolute; top:0; left:0; right:0; height:4px; opacity:.95; background:linear-gradient(90deg,#B52B3B 0 12%,#E8C46A 12% 24%,#167A54 24% 36%,#B52B3B 36% 48%,#E8C46A 48% 60%,#167A54 60% 72%,#B52B3B 72% 84%,#E8C46A 84% 92%,#167A54 92%); box-shadow:0 2px 9px rgba(232,196,106,.32); }
        @media (prefers-reduced-motion: reduce) { .ep-xmas-snow { animation:none; display:none; } }
      `}</style>
      <div aria-hidden="true" style={{ position:'absolute', inset:0, zIndex:0, overflow:'hidden', pointerEvents:'none' }}>
        <div className="ep-xmas-lights" />
        <span className="ep-xmas-snow" style={{ left:'9%', fontSize:15, animationDuration:'13s', animationDelay:'-4s' }}>✦</span>
        <span className="ep-xmas-snow" style={{ left:'31%', fontSize:12, animationDuration:'17s', animationDelay:'-11s' }}>❄</span>
        <span className="ep-xmas-snow" style={{ left:'66%', fontSize:16, animationDuration:'15s', animationDelay:'-7s' }}>✧</span>
        <span className="ep-xmas-snow" style={{ left:'88%', fontSize:13, animationDuration:'19s', animationDelay:'-13s' }}>❄</span>
      </div>
    </>
  )
}
