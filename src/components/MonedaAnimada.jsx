import React, { memo, useEffect, useRef, useState } from 'react'
import iconoEnermonedas from '../assets/icono-enermoneda.webp'

// La moneda conserva sus dos caras y su relieve; el giro se ejecuta en CSS
// sin recalcular la geometría ni actualizar el estado de React cada fotograma.
function MonedaAnimada({ size = 160, animate = true }) {
  const rootRef = useRef(null)
  const [visible, setVisible] = useState(true)
  const [paginaVisible, setPaginaVisible] = useState(() => !document.hidden)
  const radio = size / 2
  const grosor = size * .07
  const segmentos = size < 120 ? 12 : 20

  useEffect(() => {
    if (!animate) return undefined
    const onVisibility = () => setPaginaVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    onVisibility()
    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
      : null
    if (rootRef.current) observer?.observe(rootRef.current)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [animate])

  if (!animate) {
    return <img src={iconoEnermonedas} alt="" aria-hidden="true" width={size} height={size}
      decoding="async" style={{ width: size, height: size, borderRadius: '50%', display: 'block', boxShadow: '0 3px 5px rgba(0,0,0,.22)' }} />
  }

  const cara = (trasera) => (
    <span className="ep-coin-face" style={{
      width: size, height: size, marginLeft: -radio, marginTop: -radio,
      transform: `${trasera ? 'rotateY(180deg) ' : ''}translateZ(${grosor / 2}px)`,
    }}>
      <img src={iconoEnermonedas} alt="" width={size} height={size} decoding="async" />
    </span>
  )

  return (
    <div ref={rootRef} className="ep-coin" aria-hidden="true"
      style={{ width: size, height: size, perspective: size * 3.9 }}>
      <div className="ep-coin-spin" style={{ animationPlayState: visible && paginaVisible ? 'running' : 'paused' }}>
        {Array.from({ length: segmentos }, (_, i) => {
          const angulo = i * 360 / segmentos
          const arco = 2 * Math.PI * radio / segmentos + 2
          return <span key={i} className="ep-coin-edge" style={{
            width: grosor, height: arco, marginLeft: -grosor / 2, marginTop: -arco / 2,
            transform: `rotateZ(${angulo}deg) translateX(${radio}px) rotateY(90deg)`,
          }} />
        })}
        {cara(false)}
        {cara(true)}
      </div>
    </div>
  )
}

export default memo(MonedaAnimada)
