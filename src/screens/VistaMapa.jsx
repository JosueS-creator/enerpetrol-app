// v6
import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Navigation, LocateFixed, Search, X, ChevronUp, ChevronDown } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { NAVY, GREEN, BORDER, CARD, TEXT_MUTED, CIUDADES, DARK_CARD, DARK_BORDER, DARK_TEXT_MUTED } from '../theme'

function urlWaze(lat, lng) {
  return `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`
}

const COORDS_CIUDADES = {
  'Tegucigalpa':        [14.0818, -87.2068],
  'San Pedro Sula':     [15.5036, -88.0251],
  'La Ceiba':           [15.7791, -86.7870],
  'Choloma':            [15.6167, -87.9500],
  'Choluteca':          [13.3000, -87.2000],
  'Danli':              [14.0333, -86.5833],
  'Siguatepeque':       [14.6000, -87.8333],
  'El Obraje':          [14.1000, -87.2500],
  'El Paraiso':         [13.8833, -86.3500],
  'Español':            [15.4000, -87.9000],
  'La Esperanza':       [14.3000, -88.1833],
  'Las Flores':         [14.2000, -87.5000],
  'Patuca':             [15.0000, -84.5000],
  'Puerto Cortes':      [15.8500, -87.9333],
  'San Marcos de Colon':[13.4333, -86.8167],
  'Trojes':             [14.0833, -86.1833],
  'Yoro':               [15.1333, -87.1333],
}

// CSS crítico para que los divIcon de Leaflet se posicionen correctamente
const LEAFLET_ICON_CSS = `
  .ep-marker {
    background: none !important;
    border: none !important;
  }
  .ep-marker-ubic {
    background: none !important;
    border: none !important;
  }
`

export default function VistaMapa({ ciudad: ciudadPerfil, darkMode }) {
  const [ciudadVista, setCiudadVista]       = useState(ciudadPerfil)
  const [estacionesBD, setEstacionesBD]     = useState([])
  const [cargandoEstaciones, setCargandoEstaciones] = useState(true)
  const [ubicacion, setUbicacion]           = useState(null)
  const [estado, setEstado]                 = useState('inicial')
  const [seleccion, setSeleccion]           = useState(null)
  const [busqueda, setBusqueda]             = useState('')
  const [sheetExpandido, setSheetExpandido] = useState(false)
  const [mostrarCiudad, setMostrarCiudad]   = useState(false)

  const mapRef        = useRef(null)
  const mapaInstancia = useRef(null)
  const marcadores    = useRef([])
  const marcadorUbic  = useRef(null)
  const estacionesRef = useRef([])
  const mapaListoRef  = useRef(false)
  const ubicacionRef = useRef(null)

  const card      = darkMode ? DARK_CARD      : CARD
  const border    = darkMode ? DARK_BORDER    : BORDER
  const textMuted = darkMode ? DARK_TEXT_MUTED: TEXT_MUTED
  const textPrim  = darkMode ? '#E6EDF3'      : NAVY

  function crearIcono(L, sel) {
    const fill   = sel ? GREEN : NAVY
    const stroke = sel ? '#fff' : GREEN
    return L.divIcon({
      // ← FIX PRINCIPAL: className con valor real para que Leaflet
      //   preserve position:absolute en el elemento del marcador
      className: 'ep-marker',
      html: `<svg width="36" height="48" viewBox="0 0 36 48" xmlns="http://www.w3.org/2000/svg">
        <path d="M18 0 C8.059 0 0 8.059 0 18 C0 31.5 18 48 18 48 C18 48 36 31.5 36 18 C36 8.059 27.941 0 18 0Z" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>
        <circle cx="18" cy="18" r="10" fill="${stroke}" opacity="0.2"/>
        <circle cx="18" cy="18" r="6" fill="${stroke}"/>
        <text x="18" y="22" text-anchor="middle" font-family="Arial Black, sans-serif" font-weight="900" font-size="8" fill="${fill}">E</text>
      </svg>`,
      iconSize:    [36, 48],
      iconAnchor:  [18, 48],
      popupAnchor: [0, -48],
    })
  }

  const aplicarEstacionesAlMapa = useCallback((estaciones) => {
    const mapa = mapaInstancia.current
    const L = window.L
    if (!mapa || !L || !estaciones) return

    marcadores.current.forEach((m) => mapa.removeLayer(m))
    marcadores.current = []

    const validas = estaciones.filter((e) => {
      const lat = Number(e.lat), lng = Number(e.lng)
      return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    })

    validas.forEach((e) => {
      const m = L.marker([Number(e.lat), Number(e.lng)], { icon: crearIcono(L, false) })
        .addTo(mapa)
        .on('click', () => { setSeleccion(e); setSheetExpandido(true) })
      marcadores.current.push(m)
    })

    const loc = ubicacionRef.current
    if (loc) {
      mapa.setView([loc.lat, loc.lng], 14)
    } else if (validas.length === 1) {
      mapa.setView([Number(validas[0].lat), Number(validas[0].lng)], 14)
    } else if (validas.length > 1) {
      mapa.fitBounds(L.latLngBounds(validas.map((e) => [Number(e.lat), Number(e.lng)])), { padding: [60, 60], maxZoom: 15 })
    }
    mapa.invalidateSize()
  }, [])

  function inicializarMapa() {
    if (!mapRef.current || mapaInstancia.current) return
    if (mapRef.current.offsetHeight === 0) { setTimeout(inicializarMapa, 200); return }

    const L = window.L
    const coordsCiudad = COORDS_CIUDADES[ciudadPerfil] || [14.0818, -87.2068]
    const loc = ubicacionRef.current
    const mapa = L.map(mapRef.current, { center: loc ? [loc.lat, loc.lng] : coordsCiudad, zoom: loc ? 14 : 13, zoomControl: false })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap', maxZoom: 19,
    }).addTo(mapa)

    mapaInstancia.current = mapa

    setTimeout(() => {
      mapa.invalidateSize()
      mapaListoRef.current = true
      if (ubicacionRef.current) actualizarMarcadorUbicacion(ubicacionRef.current)
      if (estacionesRef.current.length > 0) {
        aplicarEstacionesAlMapa(estacionesRef.current)
      }
    }, 600)
  }

  useEffect(() => {
    let cancelado = false
    let script = null
    const alCargarLeaflet = () => { if (!cancelado && window.L) inicializarMapa() }

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link')
      link.id = 'leaflet-css'; link.rel = 'stylesheet'
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'
      document.head.appendChild(link)
    }

    if (window.L) {
      inicializarMapa()
    } else {
      script = document.getElementById('leaflet-js')
      if (!script) {
        script = document.createElement('script')
        script.id = 'leaflet-js'
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'
        document.head.appendChild(script)
      }
      script.addEventListener('load', alCargarLeaflet)
      if (window.L) alCargarLeaflet()
    }

    return () => {
      cancelado = true
      if (script) script.removeEventListener('load', alCargarLeaflet)
      if (mapaInstancia.current) {
        mapaInstancia.current.remove()
        mapaInstancia.current = null
        mapaListoRef.current = false
      }
    }
  }, [])

  useEffect(() => {
    async function cargar() {
      setCargandoEstaciones(true)
      setSeleccion(null)

      if (mapaInstancia.current) {
        const coords = COORDS_CIUDADES[ciudadVista] || [14.0818, -87.2068]
        const loc = ubicacionRef.current
        mapaInstancia.current.setView(loc ? [loc.lat, loc.lng] : coords, loc ? 14 : 13)
        mapaInstancia.current.invalidateSize()
      }

      const { data, error } = await supabase
        .from('estaciones').select('*').eq('activa', true).eq('ciudad', ciudadVista)

      const lista = (!error && data) ? data.filter((e) => {
        const lat = Number(e.lat), lng = Number(e.lng)
        return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
      }) : []
      estacionesRef.current = lista
      setEstacionesBD(lista)
      setCargandoEstaciones(false)

      if (mapaListoRef.current && lista.length > 0) {
        aplicarEstacionesAlMapa(lista)
      }
    }
    cargar()
  }, [ciudadVista, aplicarEstacionesAlMapa])

  function actualizarMarcadorUbicacion(loc) {
    const mapa = mapaInstancia.current
    const L = window.L
    if (!mapa || !L || !loc) return
    if (marcadorUbic.current) mapa.removeLayer(marcadorUbic.current)
    marcadorUbic.current = L.marker([loc.lat, loc.lng], {
      icon: L.divIcon({
        className: 'ep-marker-ubic',
        html: '<div style="width:16px;height:16px;background:#4285F4;border:3px solid white;border-radius:50%;box-shadow:0 2px 8px rgba(66,133,244,0.5);"></div>',
        iconSize: [16, 16], iconAnchor: [8, 8],
      }),
    }).addTo(mapa)
  }

  useEffect(() => {
    if (!ubicacion) return
    ubicacionRef.current = ubicacion
    actualizarMarcadorUbicacion(ubicacion)
    if (mapaInstancia.current) {
      mapaInstancia.current.setView([ubicacion.lat, ubicacion.lng], 14)
      mapaInstancia.current.invalidateSize()
    }
  }, [ubicacion])

  function pedirUbicacion(moverMapa = false) {
    if (!navigator.geolocation) { setEstado('error'); return }
    setEstado('buscando')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        ubicacionRef.current = loc
        setUbicacion(loc)
        setEstado('ok')
        if (moverMapa && mapaInstancia.current) {
          mapaInstancia.current.setView([loc.lat, loc.lng], 14)
          mapaInstancia.current.invalidateSize()
        }
      },
      () => setEstado('error'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    )
  }

  useEffect(() => { pedirUbicacion(true) }, [])

  function distanciaKm(lat1, lng1, lat2, lng2) {
    const R = 6371
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLng = ((lng2 - lng1) * Math.PI) / 180
    const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  }

  const estacionesOrdenadas = ubicacion
    ? [...estacionesBD].sort((a, b) => distanciaKm(ubicacion.lat, ubicacion.lng, a.lat, a.lng) - distanciaKm(ubicacion.lat, ubicacion.lng, b.lat, b.lng))
    : estacionesBD

  const estacionesFiltradas = busqueda
    ? estacionesOrdenadas.filter((e) => e.nombre.toLowerCase().includes(busqueda.toLowerCase()))
    : estacionesOrdenadas

  useEffect(() => {
    if (ubicacion && estacionesOrdenadas.length > 0) {
      setSeleccion(estacionesOrdenadas[0])
    }
  }, [ubicacion, estacionesBD])

  const sheetHeight = sheetExpandido ? '70vh' : '220px'

  return (
    <div style={{ position: 'relative', height: 'calc(100dvh - 130px)', overflow: 'hidden' }}>

      {/* CSS crítico para marcadores */}
      <style>{LEAFLET_ICON_CSS}</style>

      <div ref={mapRef} style={{ position: 'absolute', inset: 0, zIndex: 1 }} />

      {/* BARRA SUPERIOR */}
      <div style={{ position: 'absolute', top: 12, left: 12, right: 12, zIndex: 10 }}>
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 rounded-2xl px-4 py-3"
            style={{ background: card, boxShadow: '0 4px 20px rgba(0,0,0,0.15)' }}>
            <Search size={16} style={{ color: textMuted, flexShrink: 0 }} />
            <input type="text" placeholder="Buscar gasolinera..." value={busqueda}
              onChange={(e) => { setBusqueda(e.target.value); setSheetExpandido(true) }}
              className="flex-1 text-sm bg-transparent focus:outline-none"
              style={{ color: textPrim }} />
            {busqueda && <button onClick={() => setBusqueda('')}><X size={14} style={{ color: textMuted }} /></button>}
          </div>
          <button onClick={() => setMostrarCiudad(!mostrarCiudad)}
            className="rounded-2xl px-3 py-3 text-xs font-bold"
            style={{ background: NAVY, color: '#fff', boxShadow: '0 4px 20px rgba(0,0,0,0.15)', whiteSpace: 'nowrap' }}>
            {ciudadVista.split(' ')[0]}
          </button>
        </div>
        {mostrarCiudad && (
          <div className="mt-2 rounded-2xl overflow-hidden shadow-xl" style={{ background: card }}>
            {CIUDADES.map((c) => (
              <button key={c} onClick={() => {
                ubicacionRef.current = null
                setUbicacion(null)
                setEstado('inicial')
                if (mapaInstancia.current) {
                  if (marcadorUbic.current) mapaInstancia.current.removeLayer(marcadorUbic.current)
                  marcadorUbic.current = null
                  mapaInstancia.current.setView(COORDS_CIUDADES[c] || [14.0818, -87.2068], 13)
                }
                setCiudadVista(c)
                setMostrarCiudad(false)
              }}
                className="w-full text-left px-4 py-3 text-sm border-b"
                style={{ borderColor: border, color: c === ciudadVista ? GREEN : textPrim, fontWeight: c === ciudadVista ? '700' : '400', background: c === ciudadVista ? GREEN + '10' : card }}>
                {c}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* BOTÓN UBICACIÓN */}
      <button onClick={() => pedirUbicacion(true)}
        className="rounded-full flex items-center justify-center"
        style={{ position: 'absolute', right: 12, bottom: `calc(${sheetHeight} + 20px)`, zIndex: 10, width: 44, height: 44, background: card, boxShadow: '0 4px 16px rgba(0,0,0,0.2)' }}>
        <LocateFixed size={20} style={{ color: estado === 'ok' ? '#4285F4' : textMuted }} />
      </button>

      {/* BOTTOM SHEET */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        height: sheetHeight, zIndex: 20, background: card,
        borderRadius: '24px 24px 0 0',
        boxShadow: '0 -8px 32px rgba(0,0,0,0.15)',
        transition: 'height 0.35s cubic-bezier(0.4, 0, 0.2, 1)',
        overflow: 'hidden', display: 'flex', flexDirection: 'column',
      }}>
        <div className="flex flex-col items-center pt-3 pb-2 flex-shrink-0"
          onClick={() => setSheetExpandido(!sheetExpandido)} style={{ cursor: 'pointer' }}>
          <div className="w-10 h-1 rounded-full mb-2" style={{ background: border }} />
          <div className="flex items-center justify-between w-full px-5">
            <div>
              <p className="text-sm font-bold" style={{ color: textPrim }}>
                {estacionesFiltradas.length} estacion{estacionesFiltradas.length !== 1 ? 'es' : ''}
                {busqueda ? ' encontradas' : ' cerca de ti'}
              </p>
              {estado === 'ok' && !sheetExpandido && estacionesOrdenadas[0] && (
                <p className="text-xs" style={{ color: textMuted }}>Mas cercana: {estacionesOrdenadas[0].nombre}</p>
              )}
            </div>
            <button style={{ color: textMuted }}>
              {sheetExpandido ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
            </button>
          </div>
        </div>

        {seleccion && (
          <div className="mx-4 mb-3 rounded-2xl p-4 flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, ' + NAVY + ' 0%, #1A3D6B 100%)', boxShadow: '0 4px 16px rgba(15,42,74,0.3)' }}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-bold text-white">{seleccion.nombre}</p>
                  {seleccion.descuento && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: GREEN, color: '#fff' }}>
                      L {seleccion.descuento} desc
                    </span>
                  )}
                </div>
                {seleccion.direccion && <p className="text-xs" style={{ color: 'rgba(255,255,255,0.6)' }}>{seleccion.direccion}</p>}
                <p className="text-xs font-semibold mt-1" style={{ color: seleccion.modalidad_tarjeta === 'digital' ? '#A8E6A0' : seleccion.modalidad_tarjeta === 'fisica' ? '#FFD58A' : 'rgba(255,255,255,0.72)' }}>
                  {seleccion.modalidad_tarjeta === 'digital' ? 'Acepta tarjeta digital' : seleccion.modalidad_tarjeta === 'fisica' ? 'Requiere tarjeta física' : 'Modalidad de tarjeta por confirmar'}
                </p>
                {ubicacion && (
                  <p className="text-xs font-semibold mt-1" style={{ color: '#8FCB4D' }}>
                    {distanciaKm(ubicacion.lat, ubicacion.lng, seleccion.lat, seleccion.lng).toFixed(1)} km de distancia
                  </p>
                )}
              </div>
              <button onClick={() => setSeleccion(null)} style={{ color: 'rgba(255,255,255,0.5)', flexShrink: 0 }}><X size={16} /></button>
            </div>
            <div className="flex gap-2">
              <a href={urlWaze(seleccion.lat, seleccion.lng)} target="_blank" rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white"
                style={{ background: '#33CCFF' }}>
                <Navigation size={15} /> Iniciar ruta
              </a>
              <button onClick={() => {
                if (mapaInstancia.current) {
                  mapaInstancia.current.setView([seleccion.lat, seleccion.lng], 17)
                  mapaInstancia.current.invalidateSize()
                }
              }} className="rounded-xl px-4 py-2.5 text-sm font-bold"
                style={{ background: 'rgba(255,255,255,0.15)', color: '#fff' }}>
                Ver en mapa
              </button>
            </div>
          </div>
        )}

        <div style={{ overflowY: 'auto', flex: 1, paddingBottom: 8 }}>
          {cargandoEstaciones && <p className="text-sm text-center py-4" style={{ color: textMuted }}>Cargando estaciones...</p>}
          {!cargandoEstaciones && estacionesFiltradas.length === 0 && <p className="text-sm text-center py-4" style={{ color: textMuted }}>No se encontraron estaciones.</p>}
          {estacionesFiltradas.map((e, idx) => {
            const esSel = seleccion?.id === e.id
            const dist  = ubicacion ? distanciaKm(ubicacion.lat, ubicacion.lng, e.lat, e.lng) : null
            return (
              <div key={e.id}
                onClick={() => {
                  setSeleccion(e)
                  if (mapaInstancia.current) {
                    mapaInstancia.current.setView([e.lat, e.lng], 16)
                    mapaInstancia.current.invalidateSize()
                  }
                }}
                className="mx-4 mb-2 rounded-2xl p-3.5 flex items-center gap-3 cursor-pointer"
                style={{
                  background: esSel ? GREEN + '12' : darkMode ? '#1E2A35' : '#F8FAFC',
                  border: '1px solid ' + (esSel ? GREEN + '50' : border),
                  boxShadow: esSel ? '0 2px 12px rgba(91,174,47,0.15)' : 'none',
                }}>
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: esSel ? GREEN : NAVY }}>
                  <span className="text-white font-black text-xs">E</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="text-sm font-semibold truncate" style={{ color: textPrim }}>{e.nombre}</p>
                    {idx === 0 && estado === 'ok' && (
                      <span className="text-xs font-bold px-1.5 py-0.5 rounded-full flex-shrink-0"
                        style={{ background: GREEN + '20', color: GREEN, fontSize: '9px' }}>MAS CERCANA</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {dist !== null && <p className="text-xs font-semibold" style={{ color: GREEN }}>{dist.toFixed(1)} km</p>}
                    {e.descuento && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: GREEN, color: '#fff' }}>
                        L {e.descuento} ahorro/gal
                      </span>
                    )}
                  </div>
                </div>
                <a href={urlWaze(e.lat, e.lng)} target="_blank" rel="noopener noreferrer"
                  onClick={(ev) => ev.stopPropagation()}
                  className="rounded-xl px-3 py-2 text-xs font-bold flex-shrink-0 flex items-center gap-1"
                  style={{ background: '#33CCFF', color: '#fff' }}>
                  <Navigation size={12} />
                </a>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
