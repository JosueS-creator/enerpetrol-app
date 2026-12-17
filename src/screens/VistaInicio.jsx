import React, { useEffect, useState } from 'react'
import { MapPin, FileUp, CreditCard, Navigation, AlertCircle, ArrowUpRight } from 'lucide-react'
import { supabase } from '../supabaseClient'
import CarruselPromociones from '../components/CarruselPromociones'
import MonedaAnimada from '../components/MonedaAnimada'
import DecoracionNavidena from '../components/DecoracionNavidena'
import { BORDER, CARD, GREEN, NAVY, TEXT_MUTED, DARK_CARD, DARK_BORDER, DARK_TEXT_MUTED } from '../theme'

function distanciaKm(a, b) {
  const rad = (n) => (n * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))
}

export default function VistaInicio({ usuario, ciudad, darkMode, onNavigate, onSubirFactura }) {
  const [perfil, setPerfil] = useState(null)
  const [ubicacion, setUbicacion] = useState(null)
  const [estacionCercana, setEstacionCercana] = useState(null)
  const [estadoUbicacion, setEstadoUbicacion] = useState('buscando')
  const [cargandoEstacion, setCargandoEstacion] = useState(false)
  const [saldoVisible, setSaldoVisible] = useState(0)
  const [navidadActiva, setNavidadActiva] = useState(() => {
    const ahora = Date.now()
    return ahora >= Date.UTC(2026, 11, 1, 6) && ahora < Date.UTC(2026, 11, 26, 5, 59)
  })

  const card = darkMode ? 'rgba(7,22,37,.78)' : 'rgba(255,255,255,.88)'
  const border = darkMode ? DARK_BORDER : BORDER
  const textMuted = darkMode ? '#C2D3E0' : '#526C7F'
  const textPrimary = darkMode ? '#F5FAFF' : '#102A43'

  useEffect(() => {
    const finNavidad = Date.UTC(2026, 11, 26, 5, 59)
    const restante = finNavidad - Date.now()
    if (restante <= 0) {
      setNavidadActiva(false)
      return undefined
    }
    const temporizador = window.setTimeout(() => setNavidadActiva(false), restante)
    return () => window.clearTimeout(temporizador)
  }, [])

  useEffect(() => {
    let vigente = true
    supabase.from('perfiles').select('nombre, ciudad, galones_acumulados').eq('id', usuario.id).single()
      .then(({ data }) => { if (vigente) setPerfil(data || null) })
    if (!navigator.geolocation) {
      setEstadoUbicacion('error')
    } else {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (!vigente) return
          setUbicacion({ lat: pos.coords.latitude, lng: pos.coords.longitude })
          setEstadoUbicacion('ok')
        },
        () => { if (vigente) setEstadoUbicacion('error') },
        { enableHighAccuracy: false, timeout: 9000, maximumAge: 60000 }
      )
    }
    return () => { vigente = false }
  }, [usuario.id])

  useEffect(() => {
    if (!ubicacion) return
    let vigente = true
    async function cargarEstacionCercana() {
      setCargandoEstacion(true)
      const { data, error } = await supabase.from('estaciones')
        .select('id, nombre, ciudad, direccion, lat, lng, descuento, modalidad_tarjeta')
        .eq('activa', true)
      if (!vigente) return
      const lista = (!error && data) ? data.filter((e) => Number.isFinite(Number(e.lat)) && Number.isFinite(Number(e.lng))) : []
      const ordenadas = lista
        .map((e) => ({ ...e, distancia: distanciaKm(ubicacion, { lat: Number(e.lat), lng: Number(e.lng) }) }))
        .sort((a, b) => a.distancia - b.distancia)
      setEstacionCercana(ordenadas[0] || null)
      setCargandoEstacion(false)
    }
    cargarEstacionCercana()
    return () => { vigente = false }
  }, [ubicacion])

  useEffect(() => {
    const objetivo = Math.max(0, Math.floor(Number(perfil?.galones_acumulados) || 0))
    const inicio = performance.now()
    const duracion = 850
    let raf
    const animar = (ahora) => {
      const progreso = Math.min(1, (ahora - inicio) / duracion)
      const suave = 1 - Math.pow(1 - progreso, 3)
      setSaldoVisible(Math.round(objetivo * suave))
      if (progreso < 1) raf = requestAnimationFrame(animar)
    }
    raf = requestAnimationFrame(animar)
    return () => cancelAnimationFrame(raf)
  }, [perfil?.galones_acumulados])

  const modalidad = estacionCercana?.modalidad_tarjeta || 'pendiente'
  const tarjetaDigital = modalidad === 'digital'
  const tarjetaFisica = modalidad === 'fisica'
  const abrirSolicitudFisica = () => window.open('https://enerpetrol-web-eta.vercel.app/tarjeta-fisica', '_blank', 'noopener,noreferrer')

  const botonTarjeta = {
    titulo: tarjetaDigital ? 'Ver mi tarjeta digital' : tarjetaFisica ? 'Solicitar tarjeta física' : 'Consultar mi tarjeta',
    detalle: tarjetaDigital ? 'Muéstrala en estaciones digitales' : tarjetaFisica ? 'Solicítala para estaciones que la requieren' : 'Consulta qué modalidad necesitas',
    icono: CreditCard,
    accion: tarjetaDigital ? () => onNavigate('tarjeta') : tarjetaFisica ? abrirSolicitudFisica : () => onNavigate('mapa'),
    fondo: '#EAF0F7',
    tinta: '#173C5D',
  }

  const botones = [
    { titulo: 'Encuentra mi gasolinera', detalle: 'Ubica estaciones y descuentos', icono: MapPin, tipo: 'mapa', accion: () => onNavigate('mapa'), fondo: '#DCEEFF', tinta: '#174A7E' },
    { titulo: 'Sube tu factura', detalle: 'Registra tu compra y gana puntos', icono: FileUp, tipo: 'factura', accion: onSubirFactura, fondo: '#DFF3D9', tinta: '#347A2C' },
    { titulo: 'Mis Enermonedas', detalle: 'Consulta tu saldo y premios', tipo: 'moneda', accion: () => onNavigate('enermonedas'), fondo: '#FFF0C2', tinta: '#956B12' },
    { ...botonTarjeta, tipo: 'tarjeta' },
  ]

  return (
    <div style={{ padding: '18px 18px 28px', minHeight: '100%', background: 'radial-gradient(ellipse at 82% 12%, rgba(143,203,77,.48) 0%, transparent 36%), radial-gradient(ellipse at 12% 38%, rgba(20,91,80,.9) 0%, transparent 42%), radial-gradient(ellipse at 88% 78%, rgba(91,174,47,.34) 0%, transparent 38%), radial-gradient(ellipse at 48% 0%, rgba(39,68,99,.95) 0%, transparent 52%), linear-gradient(145deg,#071A2B 0%,#0F2A4A 48%,#0A302D 100%)', backgroundAttachment: 'fixed', position: 'relative', overflow: 'hidden' }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: .34, background: 'linear-gradient(115deg,transparent 12%,rgba(255,255,255,.12) 32%,transparent 48%,rgba(143,203,77,.12) 74%,transparent 90%)' }} />
      <div className="ep-home-orbs" aria-hidden="true">
        <span className="ep-orb ep-orb-navy" />
        <span className="ep-orb ep-orb-green" />
        <span className="ep-orb ep-orb-mint" />
        <span className="ep-orb ep-orb-blue" />
      </div>
      <DecoracionNavidena />
      <div style={{ position: 'relative', zIndex: 1 }}>
      <div style={{ marginBottom: 16 }}>
        <p style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 7, padding: '5px 10px', borderRadius: 99, color: '#FFE7A3', background: 'linear-gradient(110deg,rgba(139,25,39,.72),rgba(18,91,64,.72))', border: '1px solid rgba(255,220,145,.42)', fontSize: 10, fontWeight: 800, letterSpacing: '.45px', boxShadow: '0 3px 10px rgba(0,0,0,.16)' }}>🎄 TEMPORADA NAVIDEÑA</p>
        <p style={{ fontSize: 12, color: '#E4F1FA', fontWeight: 600, textShadow: '0 1px 5px rgba(0,0,0,.55)' }}>Tu ahorro comienza aquí</p>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.5px', textShadow: '0 2px 8px rgba(0,0,0,.65)' }}>
          {perfil?.nombre ? '¡Hola, ' + perfil.nombre + '!' : '¡Hola!'}
        </h1>
      </div>

      <div style={{
        position: 'relative', isolation: 'isolate', overflow: 'hidden',
        display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px',
        borderRadius: 20, marginBottom: 14, color: '#fff',
        background: navidadActiva
          ? 'linear-gradient(135deg,#8E1728 0%,#B92738 38%,#176342 100%)'
          : 'linear-gradient(145deg,rgba(255,255,255,.20),rgba(255,255,255,.07) 42%,rgba(4,22,38,.42))',
        border: navidadActiva ? '1px solid rgba(255,224,164,.75)' : '1px solid rgba(255,255,255,.28)',
        backdropFilter: 'blur(12px)',
        boxShadow: navidadActiva ? '0 9px 24px rgba(87,12,28,.32), inset 0 1px 0 rgba(255,255,255,.35)' : '0 8px 22px rgba(15,42,74,0.18)',
      }}>
        {navidadActiva && <>
          <div aria-hidden="true" style={{ position:'absolute', zIndex:0, top:0, bottom:0, left:'43%', width:18, background:'linear-gradient(90deg,#E8C46A,#FFF0B5 48%,#C99A3C)', boxShadow:'0 0 9px rgba(255,225,150,.3)', opacity:.92 }} />
          <div aria-hidden="true" style={{ position:'absolute', zIndex:0, left:0, right:0, top:'47%', height:17, background:'linear-gradient(180deg,#E8C46A,#FFF0B5 48%,#C99A3C)', boxShadow:'0 0 9px rgba(255,225,150,.3)', opacity:.92 }} />
          <div aria-hidden="true" style={{ position:'absolute', zIndex:0, top:'calc(47% - 13px)', left:'calc(43% - 13px)', width:42, height:42, borderRadius:'50%', border:'5px solid #F8D985', boxShadow:'0 2px 8px rgba(0,0,0,.25)', background:'radial-gradient(circle,#FFF1BC 0 22%,#D6A64D 24% 100%)' }} />
          <div aria-hidden="true" style={{ position:'absolute', zIndex:3, top:-2, right:48, width:48, height:43, transform:'rotate(18deg)', filter:'drop-shadow(0 3px 3px rgba(0,0,0,.3))' }}>
            <div style={{ position:'absolute', left:13, top:2, width:0, height:0, borderLeft:'17px solid transparent', borderRight:'17px solid transparent', borderBottom:'34px solid #C92839' }} />
            <div style={{ position:'absolute', left:8, top:27, width:35, height:9, borderRadius:8, background:'linear-gradient(180deg,#fff,#dce4e8)', border:'1px solid #d5dce1' }} />
            <div style={{ position:'absolute', left:26, top:-1, width:11, height:11, borderRadius:'50%', background:'#fff', boxShadow:'0 1px 4px rgba(0,0,0,.2)' }} />
          </div>
        </>}
        <div style={{ position:'relative', zIndex:1, width:58, height:58, flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <MonedaAnimada size={58} />
        </div>
        <div style={{ position:'relative', zIndex:1, flex:1, minWidth:0, textShadow: navidadActiva ? '0 1px 3px rgba(35,0,0,.35)' : 'none' }}>
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,.86)', fontWeight: 700 }}>MIS ENERMONEDAS</p>
          <p style={{ fontSize: 30, lineHeight: 1.1, fontWeight: 800 }}>{saldoVisible.toLocaleString('es-HN')}</p>
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,.9)' }}>Puntos acumulados por tus compras</p>
        </div>
        <button onClick={() => onNavigate('enermonedas')} aria-label="Ver mis Enermonedas"
          style={{ position:'relative', zIndex:1, background:'rgba(255,255,255,.16)', border:'1px solid rgba(255,255,255,.35)', color:'#fff', borderRadius:12, padding:9 }}>
          <ArrowUpRight size={18} />
        </button>
      </div>

      <CarruselPromociones darkMode={darkMode} />

      <section style={{
        padding: 11, borderRadius: 16, marginBottom: 12,
        background: card, border: '1px solid rgba(255,255,255,.3)', backdropFilter: 'blur(14px)',
        boxShadow: '0 3px 12px rgba(15,42,74,.05)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 7, marginBottom: 6 }}>
          <div>
            <p style={{ fontSize: 10, fontWeight: 800, color: GREEN, letterSpacing: '.5px', textTransform: 'uppercase' }}>Tu beneficio más cercano</p>
            <p style={{ fontSize: 13, fontWeight: 700, color: textPrimary }}>
              {cargandoEstacion ? 'Buscando gasolinera…' : estacionCercana?.nombre || 'Identifica tu estación más cercana'}
            </p>
          </div>
          <Navigation size={17} color={GREEN} />
        </div>

        {estadoUbicacion === 'ok' && estacionCercana ? (
          <>
            <p style={{ fontSize: 11, color: textMuted, marginBottom: 7 }}>
              {estacionCercana.distancia.toFixed(1)} km de ti · {estacionCercana.ciudad}
            </p>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 7, padding: '7px 9px',
              borderRadius: 10, marginBottom: 8,
              background: tarjetaDigital ? 'rgba(91,174,47,.10)' : tarjetaFisica ? 'rgba(217,168,62,.14)' : 'rgba(15,42,74,.06)',
              color: textPrimary,
            }}>
              {modalidad === 'digital' ? <CreditCard size={15} color={GREEN} /> : <AlertCircle size={15} color={tarjetaFisica ? '#B17B18' : textMuted} />}
              <span style={{ fontSize: 10, fontWeight: 700 }}>
                {tarjetaDigital ? 'Esta gasolinera acepta tu tarjeta digital.' : tarjetaFisica ? 'Esta gasolinera requiere tarjeta física.' : 'La modalidad de tarjeta de esta gasolinera está por confirmarse.'}
              </span>
            </div>
            <button onClick={tarjetaDigital ? () => onNavigate('tarjeta') : tarjetaFisica ? abrirSolicitudFisica : () => onNavigate('mapa')}
              style={{
                width: '100%', padding: '9px 12px', borderRadius: 10, border: 'none',
                background: GREEN, color: '#fff', fontSize: 12, fontWeight: 800,
              }}>
              {tarjetaDigital ? 'Ver mi tarjeta digital' : tarjetaFisica ? 'Solicitar tarjeta física' : 'Consultar gasolineras'}
            </button>
          </>
        ) : (
          <>
            <p style={{ fontSize: 11, color: textMuted, lineHeight: 1.4, marginBottom: 8 }}>
              {estadoUbicacion === 'buscando'
                ? 'Estamos identificando la gasolinera participante más cercana.'
                : 'Activa la ubicación para saber qué tipo de tarjeta necesitas en la gasolinera más cercana.'}
            </p>
            <button onClick={() => onNavigate('mapa')}
              style={{ width: '100%', padding: '12px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,.3)', background: card, color: textPrimary, fontSize: 13, fontWeight: 700 }}>
              Buscar gasolineras
            </button>
          </>
        )}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
        {botones.map(({ titulo, detalle, icono: Icono, tipo, accion, fondo, tinta }) => (
          <button className="ep-home-glass-button" key={titulo} onClick={accion}
            style={{
              minHeight: 132, padding: '16px 13px', textAlign: 'left',
              display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'space-between',
              borderRadius: 20,
              border: '1px solid rgba(255,255,255,.30)',
              background: 'linear-gradient(145deg,rgba(255,255,255,.24),rgba(255,255,255,.09) 52%,rgba(5,24,42,.22))',
              backdropFilter: 'blur(18px) saturate(145%)',
              WebkitBackdropFilter: 'blur(18px) saturate(145%)',
              boxShadow: '0 8px 22px rgba(2,18,32,.18), 0 2px 6px rgba(2,18,32,.12), inset 0 1px 0 rgba(255,255,255,.42), inset 0 -1px 0 rgba(255,255,255,.08)',
              transform: 'translateY(0)',
              color: '#FFFFFF',
            }}>
            <span style={{ width: 54, height: 54, borderRadius: 17, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'visible', background: 'linear-gradient(145deg,rgba(255,255,255,.27),rgba(255,255,255,.08))', border: '1px solid rgba(255,255,255,.30)', boxShadow: '5px 5px 11px rgba(2,18,32,.20), -4px -4px 10px rgba(255,255,255,.10), inset 1px 1px 2px rgba(255,255,255,.28), inset -1px -1px 3px rgba(2,18,32,.12)' }}>
              {tipo === 'moneda' ? <MonedaAnimada size={48} /> : <span style={{ display: 'grid', placeItems: 'center', width: 38, height: 38, borderRadius: 12, color: tinta, background: 'linear-gradient(145deg,rgba(255,255,255,.95),rgba(220,232,241,.72))', boxShadow: `0 3px 0 ${tinta}45, 0 5px 9px rgba(8,25,42,.2), inset 0 1px 2px #fff` }}><Icono size={23} strokeWidth={2.5} style={{ filter: 'drop-shadow(0 1px 1px rgba(0,0,0,.16))' }} /></span>}
            </span>
            <span style={{ display: 'block', marginTop: 12 }}>
              <span style={{ display: 'block', fontSize: 13, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.25, textShadow: '0 1px 4px rgba(0,12,24,.42)' }}>{titulo}</span>
              <span style={{ display: 'block', fontSize: 10, color: 'rgba(244,250,255,.86)', marginTop: 4, lineHeight: 1.35 }}>{detalle}</span>
            </span>
          </button>
        ))}
      </div>

      </div>
    </div>
  )
}
