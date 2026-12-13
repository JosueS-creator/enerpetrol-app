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
        @keyframes epSantaFlight {
          0% { transform:translate3d(-340px,0,0) scale(.86) rotate(-3deg); }
          25% { transform:translate3d(25vw,-28px,0) scale(.92) rotate(-1deg); }
          50% { transform:translate3d(50vw,-62px,0) scale(1) rotate(0deg); }
          75% { transform:translate3d(75vw,-28px,0) scale(.92) rotate(1deg); }
          100% { transform:translate3d(calc(100vw + 340px),0,0) scale(.86) rotate(3deg); }
        }
        .ep-xmas-sleigh {
          position:absolute; top:88px; left:0; width:260px; height:auto;
          opacity:1; z-index:5;
          filter:drop-shadow(0 0 6px rgba(255,239,190,1)) drop-shadow(0 0 15px rgba(255,205,92,.95)) drop-shadow(0 3px 7px rgba(0,0,0,.8));
          animation:epSantaFlight 13s linear infinite;
          will-change:transform;
        }
        .ep-xmas-snow { position:absolute; top:-28px; color:rgba(255,255,255,.88); text-shadow:0 1px 8px rgba(255,255,255,.42); animation:epSnowFall linear infinite; user-select:none; will-change:transform,opacity; }
        .ep-xmas-lights { position:absolute; top:0; left:0; right:0; height:4px; opacity:.95; background:linear-gradient(90deg,#B52B3B 0 12%,#E8C46A 12% 24%,#167A54 24% 36%,#B52B3B 36% 48%,#E8C46A 48% 60%,#167A54 60% 72%,#B52B3B 72% 84%,#E8C46A 84% 92%,#167A54 92%); box-shadow:0 2px 9px rgba(232,196,106,.32); }
        @media (prefers-reduced-motion: reduce) { .ep-xmas-snow { animation:none; display:none; } .ep-xmas-sleigh { animation:none; transform:translate3d(24vw,-20px,0); } }
      `}</style>
      <div aria-hidden="true" style={{ position:'absolute', inset:0, overflow:'visible', pointerEvents:'none' }}>
        <div className="ep-xmas-lights" />
        <svg className="ep-xmas-sleigh" viewBox="0 0 360 112" role="presentation" focusable="false">
          {/* Espejo horizontal: renos al frente, trineo detrás y Santa mirando hacia el avance */}
          <g transform="translate(360 0) scale(-1 1)">
          <g fill="#F4D58A" stroke="#70451D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            {/* Reno líder y renos de tiro */}
            <path d="M20 53l-7-13 3-2 8 11 3-12 3 1-1 15 10 6-2 4-13-4-8 8-3-2 6-10z" />
            <path d="M57 50l-5-12 3-2 7 11 3-11 3 1-1 14 9 6-2 4-12-4-8 7-3-2 6-10z" />
            <path d="M94 48l-4-12 3-2 7 10 3-11 3 1-1 14 9 6-2 4-12-4-8 7-3-2 6-10z" />
            {/* Cuerpos y patas */}
            <path d="M12 53q13-12 25 0l-2 12-5 1-2-10-5 10-4-1 2-12-7 5zM49 51q13-12 25 0l-2 12-5 1-2-10-5 10-4-1 2-12-7 5zM86 49q13-12 25 0l-2 12-5 1-2-10-5 10-4-1 2-12-7 5z" />
            {/* Riendas */}
            <path d="M35 55L50 54M72 53L87 52M109 51L137 57" fill="none" strokeWidth="2" />
            {/* Trineo */}
            <path d="M133 58h91l-10 14h-67q-13 0-14-14z" />
            <path d="M126 76q37 17 91 2" fill="none" strokeWidth="5" />
            <path d="M142 55l7-17h48l15 20z" />
            {/* Santa: cuerpo, cabeza y gorro */}
            <path d="M158 39q5-18 23-13 15 5 13 25l-28 1z" />
            <circle cx="178" cy="20" r="9" />
            <path d="M170 15q-2-14 14-11l12 12-16-4z" />
            <circle cx="182" cy="19" r="1.3" fill="#3A2418" stroke="none" />
            <path d="M186 22l4 1-4 2" fill="#F0B27D" stroke="#70451D" strokeWidth="1" />
            <circle cx="195" cy="16" r="4" fill="#F5F7FA" stroke="none" />
            <path d="M164 43q15 8 29 0" fill="none" stroke="#F5F7FA" strokeWidth="4" />
            {/* Sacos de regalos */}
            <path d="M202 49q8-17 18-7 12-8 17 7l-5 12h-27z" />
            <path d="M214 44v17m-6-12q7-7 13 0" fill="none" stroke="#D5B46B" strokeWidth="3" />
          </g>
          </g>
        </svg>
        {[
          [4,11,12,-3,'❄'],[9,16,15,-12,'✦'],[14,10,18,-7,'❄'],[19,13,14,-15,'✧'],
          [24,18,16,-5,'❄'],[29,11,20,-17,'✦'],[34,15,13,-9,'❄'],[39,10,17,-2,'✧'],
          [44,17,15,-13,'❄'],[49,12,19,-6,'✦'],[54,15,14,-18,'❄'],[59,10,16,-10,'✧'],
          [64,18,21,-4,'❄'],[69,12,13,-14,'✦'],[74,16,18,-8,'❄'],[79,11,15,-16,'✧'],
          [84,17,20,-5,'❄'],[89,12,14,-11,'✦'],[94,15,17,-19,'❄'],[98,10,19,-7,'✧']
        ].map(([left,size,duration,delay,symbol],i) => (
          <span key={i} className="ep-xmas-snow" style={{ left:left+'%', fontSize:size, animationDuration:duration+'s', animationDelay:delay+'s' }}>{symbol}</span>
        ))}
      </div>
    </>
  )
}
