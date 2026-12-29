import React, { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Play, Sparkles } from 'lucide-react'
import { supabase } from '../supabaseClient'

export default function CarruselPromociones({ darkMode = false }) {
  const [items, setItems] = useState([])
  const [indice, setIndice] = useState(0)
  const [reproducir, setReproducir] = useState(false)
  const [paginaVisible, setPaginaVisible] = useState(() => !document.hidden)

  useEffect(() => {
    const actualizar = () => setPaginaVisible(!document.hidden)
    document.addEventListener('visibilitychange', actualizar)
    return () => document.removeEventListener('visibilitychange', actualizar)
  }, [])

  useEffect(() => {
    let activo = true
    supabase.from('promociones_app')
      .select('id,titulo,descripcion,imagen_url,video_url,enlace_url')
      .eq('activo', true)
      .or('fecha_inicio.is.null,fecha_inicio.lte.' + new Date().toISOString())
      .or('fecha_fin.is.null,fecha_fin.gte.' + new Date().toISOString())
      .order('orden', { ascending: true })
      .then(({ data, error }) => {
        if (activo && !error) setItems(data && data.length ? data : [{ id: 'placeholder', titulo: 'Muy pronto: promociones para ti', descripcion: 'Aquí encontrarás ofertas, beneficios y videos de nuestras estaciones y marcas aliadas.', imagen_url: null, video_url: null, enlace_url: null, es_placeholder: true }])
      })
    return () => { activo = false }
  }, [])

  useEffect(() => {
    if (items.length < 2 || reproducir || !paginaVisible) return
    const timer = setInterval(() => setIndice((i) => (i + 1) % items.length), 6500)
    return () => clearInterval(timer)
  }, [items.length, reproducir, paginaVisible])

  useEffect(() => { setReproducir(false) }, [indice])

  if (!items.length) return null
  const actual = items[indice]
  const avanzar = (paso) => setIndice((i) => (i + paso + items.length) % items.length)
  const abrir = () => {
    if (actual.enlace_url) window.open(actual.enlace_url, '_blank', 'noopener,noreferrer')
  }

  return (
    <section aria-label="Promociones" style={{ marginBottom: 18 }}>
      <style>{`
        @keyframes promoSlideInLeft {
          from { opacity: .55; transform: translate3d(58px, 0, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        @keyframes promoGlowSweep {
          0% { opacity: 0; transform: translate3d(150%, 0, 0) skewX(-18deg); }
          18% { opacity: .85; }
          100% { opacity: 0; transform: translate3d(-360%, 0, 0) skewX(-18deg); }
        }
        .promo-slide-in {
          position: relative;
          width: 100%;
          min-height: 0;
          overflow: hidden;
          isolation: isolate;
          animation: promoSlideInLeft 1.05s cubic-bezier(.22,.75,.25,1) both;
        }
        .promo-slide-in::after {
          content: "";
          position: absolute;
          z-index: 2;
          top: -25%;
          bottom: -25%;
          left: 0;
          width: 28%;
          pointer-events: none;
          background: linear-gradient(90deg, transparent, rgba(143,203,77,.18) 25%, rgba(173,255,224,.72) 50%, rgba(143,203,77,.2) 75%, transparent);
          opacity: 0;
          animation: promoGlowSweep 1.2s ease-out .05s both;
        }
        @media (prefers-reduced-motion: reduce) {
          .promo-slide-in, .promo-slide-in::after { animation: none !important; }
        }
      `}</style>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 9 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Sparkles size={17} color={darkMode ? '#B8F36B' : '#397A25'} />
          <span style={{ fontSize: 13, fontWeight: 900, letterSpacing: '1.15px', color: darkMode ? '#FFFFFF' : '#102A43', textShadow: darkMode ? '0 2px 5px rgba(0,0,0,.8)' : '0 1px 1px rgba(255,255,255,.9)', background: darkMode ? 'rgba(7,27,48,.58)' : 'rgba(255,255,255,.82)', border: darkMode ? '1px solid rgba(255,255,255,.2)' : '1px solid rgba(16,42,67,.12)', borderRadius: 7, padding: '5px 9px' }}>PROMOCIONES PARA TI</span>
        </div>
        {items.length > 1 && <span style={{ fontSize: 10, color: darkMode ? '#B7C9D7' : '#647789' }}>{indice + 1} / {items.length}</span>}
      </div>
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 20, minHeight: 154, background: 'linear-gradient(125deg,#071B30 0%,#0F2A4A 45%,#17634A 100%)', border: '1px solid rgba(255,255,255,.18)', boxShadow: '0 12px 28px rgba(4,24,42,.24)' }}>
        <div key={actual.id} className="promo-slide-in">
          {actual.video_url && reproducir ? (
            <video key={actual.id} src={actual.video_url} controls autoPlay playsInline style={{ display: 'block', width: '100%', maxHeight: 330, objectFit: 'contain' }} />
          ) : (
            <button onClick={() => actual.video_url ? setReproducir(true) : abrir()} style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', minHeight: 0, padding: 0, border: 0, textAlign: 'left', color: '#fff', background: 'transparent', position: 'relative', cursor: actual.video_url || actual.enlace_url ? 'pointer' : 'default' }}>
              {actual.imagen_url && <img src={actual.imagen_url} alt={actual.titulo} loading="lazy" decoding="async" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />}
              <span style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', minHeight: 0, maxWidth: '78%', padding: '26px 22px' }}>
                <span style={{ fontSize: 20, lineHeight: 1.18, fontWeight: 850, textShadow: '0 2px 8px rgba(0,0,0,.35)' }}>{actual.titulo}</span>
                {actual.descripcion && <span style={{ fontSize: 12, lineHeight: 1.4, marginTop: 7, color: 'rgba(255,255,255,.86)' }}>{actual.descripcion}</span>}
                {actual.es_placeholder && <span style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', padding: '6px 10px', borderRadius: 99, background: 'rgba(143,203,77,.2)', color: '#C5F28A', fontSize: 9, fontWeight: 850, letterSpacing: '.8px' }}>PRÓXIMAMENTE</span>}
                {actual.video_url && <span style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 99, background: 'rgba(255,255,255,.18)', fontSize: 10, fontWeight: 800 }}><Play size={12} fill="currentColor" /> VER VIDEO</span>}
              </span>
            </button>
          )}
        </div>
        {items.length > 1 && <>
          <button aria-label="Promoción anterior" onClick={() => avanzar(-1)} style={{ position: 'absolute', zIndex: 3, top: '50%', left: 8, transform: 'translateY(-50%)', width: 28, height: 28, borderRadius: 99, border: '1px solid rgba(255,255,255,.3)', background: 'rgba(0,0,0,.28)', color: '#fff', display: 'grid', placeItems: 'center' }}><ChevronLeft size={17} /></button>
          <button aria-label="Siguiente promoción" onClick={() => avanzar(1)} style={{ position: 'absolute', zIndex: 3, top: '50%', right: 8, transform: 'translateY(-50%)', width: 28, height: 28, borderRadius: 99, border: '1px solid rgba(255,255,255,.3)', background: 'rgba(0,0,0,.28)', color: '#fff', display: 'grid', placeItems: 'center' }}><ChevronRight size={17} /></button>
        </>}
      </div>
      {items.length > 1 && <div style={{ display: 'flex', justifyContent: 'center', gap: 5, marginTop: 8 }}>
        {items.map((item, i) => <button key={item.id} aria-label={'Ir a promoción ' + (i + 1)} onClick={() => setIndice(i)} style={{ width: i === indice ? 18 : 6, height: 6, border: 0, borderRadius: 99, padding: 0, background: i === indice ? '#8FCB4D' : 'rgba(15,42,74,.25)', transition: 'width .2s' }} />)}
      </div>}
    </section>
  )
}
