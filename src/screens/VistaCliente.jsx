import React, { useState, useRef, useEffect } from 'react'
import { Upload, CheckCircle2, Clock, XCircle, Camera, Download, X, Copy, Check, Bell, Sparkles, AlertCircle, Trash2, MapPin, Zap, ExternalLink } from 'lucide-react'
import * as XLSX from 'xlsx'
import { supabase } from '../supabaseClient'
import TarjetaDigital from '../components/TarjetaDigital'
import { NAVY, GREEN, GREEN_LIGHT, BORDER, CARD, TEXT_MUTED } from '../theme'
import { normalizarGalones, obtenerRutaFactura } from '../utils/facturas'

const ESTADO_STYLES = {
  aprobada: { bg: 'bg-[#5BAE2F]/10', text: 'text-[#4A9123]', icon: CheckCircle2, label: 'Aprobada' },
  pendiente: { bg: 'bg-[#0F2A4A]/8', text: 'text-[#274463]', icon: Clock, label: 'Pendiente' },
  rechazada: { bg: 'bg-red-500/10', text: 'text-red-600', icon: XCircle, label: 'Rechazada' },
}
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const CARAS = [
  { valor: 'malo',      emoji: '😞', label: 'Malo',      color: '#EF4444' },
  { valor: 'regular',   emoji: '😐', label: 'Regular',   color: '#F59E0B' },
  { valor: 'bueno',     emoji: '😊', label: 'Bueno',     color: '#3B82F6' },
  { valor: 'excelente', emoji: '🤩', label: 'Excelente', color: GREEN },
]
const REFERIDOS_ACTIVO = () => {
  const ahora = new Date()
  return ahora >= new Date('2026-07-01') && ahora <= new Date('2026-08-15T23:59:59')
}
const VAPID_PUBLIC_KEY = 'BIoKfzUEtoA6YmeQpg1SVxJPgMvfgz2F2sLo6Q4xYS3-pRguyYDCZumLaS4Ha5NrL3vVd206zP_vuKkzC5YSSMs'

function clavePushActual(subscription) {
  const actual = subscription?.options?.applicationServerKey
  if (!actual) return false
  const esperada = urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
  const recibida = new Uint8Array(actual)
  return recibida.length === esperada.length && recibida.every((byte, index) => byte === esperada[index])
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  return Uint8Array.from(raw, (char) => char.charCodeAt(0))
}

async function firmarFacturas(lista) {
  return Promise.all((lista || []).map(async (factura) => {
    const ruta = obtenerRutaFactura(factura.imagen_url)
    if (!ruta) return { ...factura, imagen_url: null }
    const { data, error } = await supabase.storage.from('Facturas').createSignedUrl(ruta, 3600)
    return { ...factura, imagen_url: error ? null : data?.signedUrl || null }
  }))
}

const CSS = `
  @keyframes epSheetIn  { from { transform: translateY(100%); } to { transform: translateY(0); } }
  @keyframes epOverlayIn { from { background: rgba(0,0,0,0); } to { background: rgba(0,0,0,0.55); } }
  @keyframes epIconFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-3px)} }
  @keyframes epBlink    { 0%,100%{opacity:1} 50%{opacity:.3} }
  @keyframes epFloat {
    0%,100% { transform: translateY(0); box-shadow: 0 8px 28px rgba(91,174,47,0.45); }
    50%     { transform: translateY(-5px); box-shadow: 0 16px 40px rgba(91,174,47,0.6); }
  }
  @keyframes glowRun {
    0%   { background-position: 0% 0%; }
    25%  { background-position: 100% 0%; }
    50%  { background-position: 100% 100%; }
    75%  { background-position: 0% 100%; }
    100% { background-position: 0% 0%; }
  }
  @keyframes glowPulse { 0%,100% { opacity: 0.7; } 50% { opacity: 1; } }
  @keyframes btn3dFloat {
    0%,100% { transform: translateY(0); box-shadow: 0 8px 0 #2A6B14, 0 10px 20px rgba(91,174,47,0.5); }
    50%     { transform: translateY(-3px); box-shadow: 0 11px 0 #2A6B14, 0 14px 28px rgba(91,174,47,0.6); }
  }
  .btn-3d {
    position: relative;
    background: linear-gradient(180deg, #7DD44A 0%, #5BAE2F 40%, #4A9123 100%);
    border-radius: 18px; border: none; cursor: pointer;
    color: #fff; font-weight: 800; font-size: 15px; padding: 17px 20px;
    width: 100%; display: flex; align-items: center; justify-content: center; gap: 10px;
    box-shadow: 0 8px 0 #2A6B14, 0 10px 20px rgba(91,174,47,0.5);
    animation: btn3dFloat 3s ease-in-out infinite;
    text-shadow: 0 1px 2px rgba(0,0,0,0.2);
    transition: transform 0.08s ease, box-shadow 0.08s ease;
  }
  .btn-3d:active {
    transform: translateY(5px) !important;
    box-shadow: 0 3px 0 #2A6B14, 0 4px 8px rgba(91,174,47,0.4) !important;
    animation: none !important;
  }
  .tarjeta-glow-wrap {
    position: relative; border-radius: 22px; padding: 2px;
    animation: glowPulse 2.5s ease-in-out infinite;
  }
  .tarjeta-glow-wrap::before {
    content: ''; position: absolute; inset: -2px; border-radius: 24px;
    background: linear-gradient(90deg,
      transparent 0%, rgba(91,174,47,0.9) 20%, rgba(143,203,77,1) 40%,
      rgba(255,255,255,0.6) 50%, rgba(143,203,77,1) 60%, rgba(91,174,47,0.9) 80%, transparent 100%
    );
    background-size: 300% 300%;
    animation: glowRun 3s linear infinite; z-index: 0;
  }
  .tarjeta-glow-inner { position: relative; z-index: 1; border-radius: 20px; overflow: hidden; }
`

async function leerGalonesDeFactura(archivo) {
  const { data: { session }, error: errorSesion } = await supabase.auth.getSession()
  if (errorSesion || !session?.access_token) {
    return { galones: null, error: 'Tu sesión no está activa. Inicia sesión de nuevo o ingresa los galones manualmente.' }
  }

  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (evento) => resolve(evento.target.result.split(',')[1])
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'))
    reader.readAsDataURL(archivo)
  })

  const { data, error } = await supabase.functions.invoke('leer-factura-ocr', {
    body: { imagenBase64: base64 },
    headers: { Authorization: 'Bearer ' + session.access_token },
  })
  if (error) {
    return {
      galones: null,
      error: error.status === 401
        ? 'No se pudo validar tu sesión para leer la factura. Ingresa los galones manualmente y vuelve a iniciar sesión si el problema continúa.'
        : 'No pudimos leer automáticamente la factura. Ingresa los galones manualmente.',
    }
  }

  const cantidad = normalizarGalones(data?.galones)
  return cantidad
    ? { galones: cantidad, error: '' }
    : { galones: null, error: data?.error ? 'No se pudo leer la cantidad. Ingresa los galones manualmente.' : '' }
}
export default function VistaCliente({ usuario, irATab, abrirCarga = false, onCargaAbierta }) {
  const [perfil,               setPerfil]               = useState(null)
  const [facturas,             setFacturas]             = useState([])
  const [estaciones,           setEstaciones]           = useState([])
  const [notificaciones,       setNotificaciones]       = useState([])
  const [cargando,             setCargando]             = useState(true)
  const [galones,              setGalones]              = useState('')
  const [archivo,              setArchivo]              = useState(null)
  const [archivoPreview,       setArchivoPreview]       = useState(null)
  const [estacionSeleccionada, setEstacionSeleccionada] = useState('')
  const [estacionNoAcumula,    setEstacionNoAcumula]    = useState(false)
  const [subiendo,             setSubiendo]             = useState(false)
  const [enviado,              setEnviado]              = useState(false)
  const [generandoReporte,     setGenerandoReporte]     = useState(false)
  const [mostrarCalificacion,  setMostrarCalificacion]  = useState(false)
  const [facturaRecienSubida,  setFacturaRecienSubida]  = useState(null)
  const [calificacion,         setCalificacion]         = useState(null)
  const [comentario,           setComentario]           = useState('')
  const [enviandoCalificacion, setEnviandoCalificacion] = useState(false)
  const [copiado,              setCopiado]              = useState(false)
  const [notifActivadas,       setNotifActivadas]       = useState(false)
  const [activandoNotif,       setActivandoNotif]       = useState(false)
  const [errorNotif,           setErrorNotif]           = useState('')
  const [leyendoOCR,           setLeyendoOCR]           = useState(false)
  const [ocrResultado,         setOcrResultado]         = useState(null)
  const [errorFactura,         setErrorFactura]         = useState('')
  const [mostrarSheet,         setMostrarSheet]         = useState(false)
  const [sheetEstado,          setSheetEstado]          = useState('opciones')
  const [mostrarEliminarCuenta,setMostrarEliminarCuenta]= useState(false)
  const [mostrarOpinionApp, setMostrarOpinionApp] = useState(false)
  const [mostrarFeedbackGooglePlay, setMostrarFeedbackGooglePlay] = useState(false)
  const [opinionValoracion, setOpinionValoracion] = useState('')
  const [opinionTipo, setOpinionTipo] = useState('general')
  const [opinionTexto, setOpinionTexto] = useState('')
  const [enviandoOpinion, setEnviandoOpinion] = useState(false)
  const [errorOpinion, setErrorOpinion] = useState('')
  const [opinionEnviada, setOpinionEnviada] = useState(false)
  const [eliminandoCuenta,     setEliminandoCuenta]     = useState(false)
  const [confirmacionTexto,    setConfirmacionTexto]    = useState('')
  const [verTodasFacturas,     setVerTodasFacturas]     = useState(false)

  async function cargarDatos() {
    const { data: p } = await supabase.from('perfiles').select('*').eq('id', usuario.id).single()
    setPerfil(p)
    const { data: f } = await supabase.from('facturas').select('*').eq('cliente_id', usuario.id).order('creado_en', { ascending: false })
    setFacturas(await firmarFacturas(f || []))
    const { data: e } = await supabase.from('estaciones').select('id, nombre, ciudad, acumula_puntos').eq('activa', true).eq('ciudad', p?.ciudad || 'Tegucigalpa').order('nombre')
    setEstaciones(e || [])
    const { data: n } = await supabase.from('notificaciones').select('*').eq('usuario_id', usuario.id).order('creado_en', { ascending: false })
    setNotificaciones(n || [])
    try {
      if ('serviceWorker' in navigator && 'PushManager' in window) {
        const reg = await navigator.serviceWorker.ready
        const suscripcion = await reg.pushManager.getSubscription()
        setNotifActivadas(clavePushActual(suscripcion))
      }
    } catch {}
    setCargando(false)
  }

  useEffect(() => { cargarDatos() }, [usuario.id])

  function abrirSheet() {
    setMostrarSheet(true); setSheetEstado('opciones')
    setGalones(''); setOcrResultado(null); setErrorFactura(''); setArchivo(null); setArchivoPreview(null)
  }
  function cerrarSheet() { setMostrarSheet(false); setSheetEstado('opciones') }

  useEffect(() => {
    if (abrirCarga && !cargando) {
      abrirSheet()
      onCargaAbierta?.()
    }
  }, [abrirCarga, cargando])

  async function activarNotificaciones() {
    setActivandoNotif(true)
    setErrorNotif('')
    let endpointAnterior = null
    let anteriorCancelada = false
    try {
      if ((await Notification.requestPermission()) !== 'granted') {
        setErrorNotif('Necesitas permitir las notificaciones en tu navegador para activarlas.')
        return
      }
      const reg = await navigator.serviceWorker.ready
      const anterior = await reg.pushManager.getSubscription()
      endpointAnterior = anterior && !clavePushActual(anterior) ? anterior.endpoint : null
      if (endpointAnterior) {
        const cancelada = await anterior.unsubscribe()
        const suscripcionRestante = await reg.pushManager.getSubscription()
        if (!cancelada && suscripcionRestante) {
          throw new Error('No se pudo cancelar la suscripción anterior.')
        }
        anteriorCancelada = !suscripcionRestante
      }
      const sub = clavePushActual(anterior)
        ? anterior
        : await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) })
      const { endpoint, keys } = sub.toJSON()
      if (!endpoint || !keys?.p256dh || !keys?.auth) {
        throw new Error('El navegador devolvió una suscripción incompleta.')
      }
      const { error: errorGuardar } = await supabase.from('push_subscriptions').upsert(
        { usuario_id: usuario.id, endpoint, p256dh: keys.p256dh, auth: keys.auth },
        { onConflict: 'usuario_id,endpoint' }
      )
      if (errorGuardar) throw errorGuardar
      setNotifActivadas(true)

      if (endpointAnterior && endpointAnterior !== endpoint) {
        const { error: errorEliminarAnterior } = await supabase.from('push_subscriptions').delete()
          .eq('usuario_id', usuario.id)
          .eq('endpoint', endpointAnterior)
        if (errorEliminarAnterior) {
          console.error('Notificaciones activadas, pero no se pudo limpiar el registro anterior:', errorEliminarAnterior)
          setErrorNotif('Las notificaciones están activadas, pero quedó pendiente limpiar un registro anterior.')
        }
      }
    } catch (error) {
      console.error('No se pudieron activar las notificaciones:', error)
      setNotifActivadas(false)
      let limpiezaPendiente = false
      if (endpointAnterior && anteriorCancelada) {
        try {
          const { error: errorEliminarAnterior } = await supabase.from('push_subscriptions').delete()
            .eq('usuario_id', usuario.id)
            .eq('endpoint', endpointAnterior)
          if (errorEliminarAnterior) {
            limpiezaPendiente = true
            console.error('No se pudo limpiar el registro de la suscripción anterior:', errorEliminarAnterior)
          }
        } catch (errorLimpieza) {
          limpiezaPendiente = true
          console.error('No se pudo limpiar el registro de la suscripción anterior:', errorLimpieza)
        }
      }
      setErrorNotif(limpiezaPendiente
        ? 'No pudimos activar las notificaciones y quedó pendiente limpiar un registro anterior. Inténtalo de nuevo.'
        : 'No pudimos activar las notificaciones. Comprueba tu conexión y los permisos del navegador e inténtalo de nuevo.')
    } finally {
      setActivandoNotif(false)
    }
  }

  async function marcarLeida(id) {
    await supabase.from('notificaciones').delete().eq('id', id)
    setNotificaciones((prev) => prev.filter((n) => n.id !== id))
  }
  async function marcarTodasLeidas() {
    await supabase.from('notificaciones').delete().eq('usuario_id', usuario.id)
    setNotificaciones([])
    if ('clearAppBadge' in navigator) navigator.clearAppBadge()
  }

  function handleArchivo(e) {
    const f = e.target.files?.[0]
    if (!f) return
    // Reset input para permitir seleccionar el mismo archivo de nuevo
    e.target.value = ''
    setGalones(''); setOcrResultado(null); setErrorFactura(''); setSheetEstado('ocr')
    const reader = new FileReader()
    reader.onload = (ev) => {
      setArchivoPreview(ev.target.result)
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const MAX = 1200
        let w = img.width, h = img.height
        if (w > h) { if (w > MAX) { h = h * MAX / w; w = MAX } }
        else       { if (h > MAX) { w = w * MAX / h; h = MAX } }
        canvas.width = w; canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        canvas.toBlob(async (blob) => {
          const nombre = f.name.replace(/\.heic$/i,'.jpg').replace(/\.heif$/i,'.jpg').replace(/[^a-zA-Z0-9._-]/g,'_')
          const comprimido = new File([blob], nombre, { type: 'image/jpeg' })
          setArchivo(comprimido)
          setLeyendoOCR(true)
          const resultado = await leerGalonesDeFactura(comprimido).catch(() => ({
            galones: null,
            error: 'No pudimos leer automáticamente la factura. Ingresa los galones manualmente.',
          }))
          setLeyendoOCR(false)
          if (resultado.galones) { setGalones(String(resultado.galones)); setOcrResultado('exito') }
          else { setOcrResultado('manual') }
          setErrorFactura(resultado.error || '')
        }, 'image/jpeg', 0.7)
      }
      img.src = ev.target.result
    }
    reader.readAsDataURL(f)
  }

  function copiarCodigo() {
    if (!perfil?.numero_tarjeta) return
    navigator.clipboard.writeText(perfil.numero_tarjeta).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2000) })
  }

  async function handleEnviar() {
    if (!archivo) return
    const cantidad = normalizarGalones(galones)
    if (cantidad === null) {
      setErrorFactura('Ingresa una cantidad válida de galones antes de enviar la factura.')
      return
    }

    setErrorFactura('')
    setSubiendo(true)
    const nombre = `${usuario.id}/${Date.now()}_${archivo.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`
    let archivoSubido = false

    try {
      const { error: errSubida } = await supabase.storage.from('Facturas').upload(nombre, archivo)
      if (errSubida) {
        setErrorFactura('No pudimos guardar la imagen de tu factura. Intenta nuevamente.')
        return
      }
      archivoSubido = true

      const { data: facturaData, error: errFactura } = await supabase.from('facturas').insert({
        cliente_id: usuario.id,
        estacion_id: estacionSeleccionada ? parseInt(estacionSeleccionada) : null,
        galones: cantidad,
        imagen_url: nombre, estado: 'pendiente',
      }).select().single()
      if (errFactura) throw errFactura

      setGalones(''); setArchivo(null); setArchivoPreview(null)
      setEstacionSeleccionada(''); setOcrResultado(null); setErrorFactura('')
      setEnviado(true); setTimeout(() => setEnviado(false), 2500)
      setFacturaRecienSubida(facturaData)
      cerrarSheet()
      setMostrarCalificacion(true)
      cargarDatos()
    } catch {
      if (archivoSubido) {
        try {
          const { error: errorLimpieza } = await supabase.storage.from('Facturas').remove([nombre])
          setErrorFactura(errorLimpieza
            ? 'No pudimos registrar la factura ni limpiar la imagen subida. Conserva esta pantalla e inténtalo más tarde.'
            : 'No pudimos registrar la factura. La imagen temporal se eliminó; inténtalo nuevamente.')
        } catch {
          setErrorFactura('No pudimos registrar la factura ni confirmar la limpieza de la imagen subida. Inténtalo más tarde.')
        }
      } else {
        setErrorFactura('No pudimos guardar la imagen de tu factura. Intenta nuevamente.')
      }
    } finally {
      setSubiendo(false)
    }
  }

  async function enviarCalificacion() {
    if (!calificacion) return
    const negativa = calificacion === 'malo' || calificacion === 'regular'
    if (negativa && !comentario.trim()) return
    setEnviandoCalificacion(true)
    await supabase.from('calificaciones').insert({
      cliente_id: usuario.id,
      estacion_id: facturaRecienSubida?.estacion_id || null,
      factura_id: facturaRecienSubida?.id || null,
      calificacion, comentario: comentario.trim() || null,
    })
    setEnviandoCalificacion(false); setMostrarCalificacion(false)
    setCalificacion(null); setComentario(''); setFacturaRecienSubida(null)
  }

  async function enviarOpinionApp() {
    if (!opinionValoracion || opinionTexto.trim().length < 3) {
      setErrorOpinion('Selecciona una valoración y escribe al menos 3 caracteres.')
      return
    }
    setEnviandoOpinion(true)
    setErrorOpinion('')
    try {
      const { error } = await supabase.from('opiniones_app').insert({
        usuario_id: usuario.id,
        calificacion: opinionValoracion,
        tipo: opinionTipo,
        comentario: opinionTexto.trim(),
        version_app: 'Enerpetrol PWA/TWA',
        plataforma: /Android/i.test(navigator.userAgent) ? 'Android' : /iPhone|iPad/i.test(navigator.userAgent) ? 'iOS' : 'Web',
      })
      if (error) throw error
      setOpinionEnviada(true)
      setOpinionTexto('')
      setOpinionValoracion('')
      setTimeout(() => { setMostrarOpinionApp(false); setOpinionEnviada(false) }, 1800)
    } catch (error) {
      console.error('Error enviando opinión de la app:', error)
      setErrorOpinion('No pudimos enviar tu opinión. Inténtalo de nuevo.')
    } finally {
      setEnviandoOpinion(false)
    }
  }

  async function descargarReporte(tipo) {
    setGenerandoReporte(true)
    const ahora = new Date()
    let inicio, fin, etiqueta
    if (tipo === 'semanal') {
      const d = ahora.getDay()
      inicio = new Date(ahora); inicio.setDate(ahora.getDate() - d); inicio.setHours(0,0,0,0)
      fin = new Date(inicio); fin.setDate(inicio.getDate() + 7)
      etiqueta = 'Semana_' + inicio.toLocaleDateString('es-HN').replace(/\//g,'-')
    } else {
      inicio = new Date(ahora.getFullYear(), ahora.getMonth(), 1)
      fin    = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 1)
      etiqueta = MESES[ahora.getMonth()] + '_' + ahora.getFullYear()
    }
    const { data: lista } = await supabase.from('facturas').select('*')
      .eq('cliente_id', usuario.id).gte('creado_en', inicio.toISOString()).lt('creado_en', fin.toISOString()).order('creado_en', { ascending: true })
    setGenerandoReporte(false)
    const periodo = lista || []
    const aprobadas = periodo.filter((f) => f.estado === 'aprobada')
    const total = aprobadas.reduce((acc, f) => acc + (Number(f.galones) || 0), 0)
    const wb = XLSX.utils.book_new()    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
      ['Mi reporte - Enerpetrol'], ['Periodo', etiqueta.replace(/_/g,' ')], [],
      ['Total facturas', periodo.length], ['Aprobadas', aprobadas.length],
      ['Total galones', total], ['Enermonedas', Math.floor(total)],
    ]), 'Resumen')
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
      ['Fecha','Galones','Estado'],
      ...periodo.map((f) => [new Date(f.creado_en).toLocaleDateString('es-HN'), f.galones ? Number(f.galones) : 'No indicado', f.estado]),
    ]), 'Facturas')
    XLSX.writeFile(wb, `Enerpetrol_MiConsumo_${etiqueta}.xlsx`)
  }

  async function eliminarCuenta() {
    setEliminandoCuenta(true)
    try {
      await supabase.from('notificaciones').delete().eq('usuario_id', usuario.id)
      await supabase.from('push_subscriptions').delete().eq('usuario_id', usuario.id)
      await supabase.from('calificaciones').delete().eq('cliente_id', usuario.id)
      await supabase.from('canjes').delete().eq('cliente_id', usuario.id)
      await supabase.from('facturas').delete().eq('cliente_id', usuario.id)
      await supabase.from('referidos').delete().eq('referido_id', usuario.id)
      await supabase.from('perfiles').delete().eq('id', usuario.id)
      await supabase.auth.signOut()
      localStorage.clear()
    } catch (e) { console.error(e) }
    setEliminandoCuenta(false)
  }

  if (cargando || !perfil) return <div className="px-5 pt-6 text-sm" style={{ color: TEXT_MUTED }}>Cargando tu cuenta...</div>

  const negativa = calificacion === 'malo' || calificacion === 'regular'
  const puedeEnviarCalificacion = calificacion && (!negativa || comentario.trim())
  const notifNoLeidas = notificaciones.filter((n) => !n.leida)

  return (
    <div style={{ paddingBottom: 24 }}>
      <style>{CSS}</style>

      {/* ── Modal Calificación ── */}
      {mostrarCalificacion && (
        <div className="fixed inset-0 flex items-center justify-center z-50 px-6" style={{ background: 'rgba(0,0,0,0.6)' }}>
          <div className="w-full max-w-sm rounded-2xl p-6" style={{ background: CARD }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold" style={{ color: NAVY }}>¿Cómo fue la atención?</h3>
              <button onClick={() => setMostrarCalificacion(false)}><X size={18} style={{ color: TEXT_MUTED }} /></button>
            </div>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {CARAS.map((c) => (
                <button key={c.valor} onClick={() => setCalificacion(c.valor)}
                  className="flex flex-col items-center gap-1 rounded-xl py-3 border"
                  style={{ borderColor: calificacion === c.valor ? c.color : BORDER, background: calificacion === c.valor ? c.color + '18' : '#F7F8FA' }}>
                  <span style={{ fontSize: 28 }}>{c.emoji}</span>
                  <span className="text-xs font-semibold" style={{ color: calificacion === c.valor ? c.color : TEXT_MUTED }}>{c.label}</span>
                </button>
              ))}
            </div>
            {negativa && (
              <div className="mb-4">
                <label className="text-xs font-semibold mb-1.5 block" style={{ color: '#EF4444' }}>Cuéntanos qué pasó (obligatorio)</label>
                <textarea value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="Describe tu experiencia..." rows={3}
                  className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none resize-none" style={{ borderColor: '#EF4444', color: NAVY }} />
              </div>
            )}
            {calificacion && !negativa && (
              <div className="mb-4">
                <label className="text-xs mb-1.5 block" style={{ color: TEXT_MUTED }}>Comentario adicional (opcional)</label>
                <textarea value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="Algo más..." rows={2}
                  className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none resize-none" style={{ borderColor: BORDER, color: NAVY }} />
              </div>
            )}
            <button onClick={enviarCalificacion} disabled={!puedeEnviarCalificacion || enviandoCalificacion}
              className="w-full rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-40" style={{ background: GREEN }}>
              {enviandoCalificacion ? 'Enviando...' : 'Enviar calificación'}
            </button>
            <button onClick={() => setMostrarCalificacion(false)} className="w-full text-xs text-center mt-3" style={{ color: TEXT_MUTED }}>Omitir</button>
          </div>
        </div>
      )}

      {/* ── Bottom Sheet overlay ── */}
      {mostrarSheet && (
        <div className="fixed inset-0 z-40" style={{ background: 'rgba(0,0,0,0.55)', animation: 'epOverlayIn 0.35s ease both' }} onClick={cerrarSheet} />
      )}

      {/* ── Bottom Sheet ── */}
      {mostrarSheet && (
        <div className="fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl px-5 pb-10"
          style={{ background: '#fff', maxWidth: 480, margin: '0 auto', boxShadow: '0 -8px 40px rgba(0,0,0,0.15)', animation: 'epSheetIn 0.4s cubic-bezier(0.23,1,0.32,1) both' }}
          onClick={(e) => e.stopPropagation()}>
          <div style={{ width: 40, height: 4, background: '#E0E4E8', borderRadius: 2, margin: '14px auto 20px' }} />

          {sheetEstado === 'opciones' && (
            <>
              <p className="text-base font-bold mb-1" style={{ color: NAVY }}>Subir factura</p>
              <p className="text-xs mb-5" style={{ color: TEXT_MUTED }}>Gana Enermonedas con cada compra</p>
              <div className="grid grid-cols-2 gap-3 mb-4">
                {/* CÁMARA — label envuelve input directamente, funciona en iOS y Android */}
                <label className="rounded-2xl flex flex-col items-center gap-3 py-5 cursor-pointer"
                  style={{ background: '#F5F7FA', border: '1px solid #E8EDF2' }}>
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleArchivo} />
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center relative"
                    style={{ background: 'rgba(55,138,221,0.1)', border: '1px solid rgba(55,138,221,0.2)', animation: 'epIconFloat 3s ease-in-out infinite' }}>
                    <Camera size={28} style={{ color: '#378ADD' }} />
                    <div style={{ position:'absolute', top:4, right:4, width:10, height:10, borderRadius:'50%', background: GREEN, border: '2px solid white', animation: 'epBlink 1.8s ease-in-out infinite' }} />
                  </div>
                  <div><p className="text-sm font-bold" style={{ color: NAVY }}>Cámara</p><p className="text-xs" style={{ color: TEXT_MUTED }}>Tomar foto</p></div>
                </label>
                {/* GALERÍA */}
                <label className="rounded-2xl flex flex-col items-center gap-3 py-5 cursor-pointer"
                  style={{ background: '#F5F7FA', border: '1px solid #E8EDF2' }}>
                  <input type="file" accept="image/*" className="hidden" onChange={handleArchivo} />
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                    style={{ background: 'rgba(91,174,47,0.1)', border: '1px solid rgba(91,174,47,0.2)', animation: 'epIconFloat 3s ease-in-out infinite 0.3s' }}>
                    <Upload size={28} style={{ color: GREEN }} />
                  </div>
                  <div><p className="text-sm font-bold" style={{ color: NAVY }}>Galería</p><p className="text-xs" style={{ color: TEXT_MUTED }}>Elegir imagen</p></div>
                </label>
              </div>
              <div className="flex items-center gap-2 rounded-xl p-3 mb-4"
                style={{ background: 'rgba(91,174,47,0.07)', border: '1px solid rgba(91,174,47,0.18)' }}>
                <Sparkles size={14} style={{ color: GREEN, flexShrink: 0 }} />
                <p className="text-xs font-semibold" style={{ color: '#3D7A1F' }}>Lectura automática de galones activada</p>
              </div>
              <button onClick={cerrarSheet} className="w-full py-3 rounded-2xl text-sm font-semibold"
                style={{ border: '1px solid #E8EDF2', color: TEXT_MUTED }}>Cancelar</button>
            </>
          )}

          {sheetEstado === 'ocr' && (
            <>
              <p className="text-base font-bold mb-4" style={{ color: NAVY }}>Revisando factura</p>
              {archivoPreview && (
                <div className="rounded-2xl overflow-hidden mb-3 relative" style={{ border: '1px solid ' + BORDER }}>
                  <img src={archivoPreview} alt="Factura" className="w-full object-contain" style={{ maxHeight: 150 }} />
                  <button onClick={() => { setArchivo(null); setArchivoPreview(null); setGalones(''); setOcrResultado(null); setSheetEstado('opciones') }}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center"
                    style={{ background: 'rgba(0,0,0,0.5)' }}>
                    <X size={14} className="text-white" />
                  </button>
                </div>
              )}
              {leyendoOCR && (
                <div className="rounded-xl p-3 mb-3 flex items-center gap-2"
                  style={{ background: GREEN + '10', border: '1px solid ' + GREEN + '30' }}>
                  <div className="w-4 h-4 rounded-full border-2 animate-spin flex-shrink-0" style={{ borderColor: GREEN, borderTopColor: 'transparent' }} />
                  <p className="text-xs font-semibold" style={{ color: GREEN }}>Leyendo factura automáticamente...</p>
                </div>
              )}
              {ocrResultado === 'exito' && !leyendoOCR && (
                <div className="rounded-xl p-3 mb-3 flex items-center gap-2"
                  style={{ background: GREEN + '10', border: '1px solid ' + GREEN + '30' }}>
                  <CheckCircle2 size={16} style={{ color: GREEN, flexShrink: 0 }} />
                  <div>
                    <p className="text-xs font-bold" style={{ color: GREEN }}>Galones detectados automáticamente</p>
                    <p className="text-xs" style={{ color: TEXT_MUTED }}>Verifica el valor antes de enviar</p>
                  </div>
                </div>
              )}
              {ocrResultado === 'manual' && !leyendoOCR && (
                <div className="rounded-xl p-3 mb-3 flex items-center gap-2" role="status"
                  style={{ background: '#FEF9C3', border: '1px solid #FDE047' }}>
                  <AlertCircle size={16} style={{ color: '#854D0E', flexShrink: 0 }} />
                  <div>
                    <p className="text-xs font-bold" style={{ color: '#854D0E' }}>No se pudo leer la cantidad</p>
                    <p className="text-xs" style={{ color: '#A16207' }}>Ingresa los galones manualmente</p>
                  </div>
                </div>
              )}
              {errorFactura && (
                <p role="alert" className="text-xs mb-3" style={{ color: '#B91C1C' }}>{errorFactura}</p>
              )}
              <label className="text-xs mb-1.5 block" style={{ color: TEXT_MUTED }}>Gasolinera donde cargaste</label>
              <select value={estacionSeleccionada} onChange={(e) => {
                setEstacionSeleccionada(e.target.value)
                const est = estaciones.find(s => String(s.id) === e.target.value)
                setEstacionNoAcumula(est ? est.acumula_puntos === false : false)
              }} className="w-full rounded-xl border px-3 py-2.5 text-sm mb-3 focus:outline-none"
                style={{ borderColor: BORDER, color: estacionSeleccionada ? NAVY : '#9AA5AE', background: '#fff' }}>
                <option value="">Selecciona la gasolinera (opcional)</option>
                {estaciones.map((e) => <option key={e.id} value={e.id}>{e.nombre} — {e.ciudad}</option>)}
              </select>
              {estacionNoAcumula && (
                <div className="rounded-xl p-3 mb-3 flex items-center gap-2"
                  style={{ background: '#FEF9C3', border: '1px solid #FDE047' }}>
                  <AlertCircle size={15} style={{ color: '#854D0E', flexShrink: 0 }} />
                  <p className="text-xs" style={{ color: '#854D0E' }}>Esta gasolinera aún no acumula Enermonedas. Tu factura será aprobada pero no sumará puntos.</p>
                </div>
              )}
              <label className="text-xs mb-1.5 block" style={{ color: TEXT_MUTED }}>
                Galones {ocrResultado === 'exito' ? '(detectados — puedes corregir)' : ''}
              </label>
              <input type="number" min="0.01" max="1000" step="0.01" value={galones} onChange={(e) => { setGalones(e.target.value); setErrorFactura('') }} placeholder="Ej. 20.50"
                className="w-full rounded-xl border px-3 py-2.5 text-sm mb-4 focus:outline-none"
                style={{ borderColor: ocrResultado === 'exito' ? GREEN : BORDER, color: NAVY, background: ocrResultado === 'exito' ? GREEN + '08' : '#fff', fontWeight: ocrResultado === 'exito' ? '700' : '400' }} />
              <button onClick={handleEnviar} disabled={!archivo || subiendo || leyendoOCR || normalizarGalones(galones) === null}
                className="w-full rounded-2xl py-3.5 text-sm font-bold flex items-center justify-center gap-2 text-white disabled:opacity-40 mb-2"
                style={{ background: 'linear-gradient(135deg, #5BAE2F, #3D7A1F)', boxShadow: '0 4px 16px rgba(91,174,47,0.4)' }}>
                <Upload size={15} />
                {subiendo ? 'Subiendo...' : leyendoOCR ? 'Leyendo factura...' : 'Enviar para revisión'}
              </button>
              {enviado && <p className="text-xs text-center mb-2" style={{ color: '#4A9123' }}>✅ Factura enviada correctamente.</p>}
              <button onClick={cerrarSheet} className="w-full py-3 rounded-2xl text-sm font-semibold"
                style={{ border: '1px solid #E8EDF2', color: TEXT_MUTED }}>Cancelar</button>
            </>
          )}
        </div>
      )}

      {/* ══ CONTENIDO SECUNDARIO ══ */}
      <div style={{ padding: '20px 16px 0' }}>

        {/* Opinión sobre Enerpetrol */}
        <button onClick={() => { setMostrarOpinionApp(true); setErrorOpinion(''); setOpinionEnviada(false) }}
          className="w-full rounded-2xl border p-4 mb-4 flex items-center justify-between text-left"
          style={{ borderColor: GREEN + '55', background: CARD }}>
          <div><p className="text-sm font-bold" style={{ color: NAVY }}>Comparte tu opinión sobre Enerpetrol</p><p className="text-xs mt-1" style={{ color: TEXT_MUTED }}>Ayúdanos a mejorar la aplicación</p></div>
          <Sparkles size={18} style={{ color: GREEN }} />
        </button>

        {/* Feedback privado de Google Play para beta testers */}
        <button onClick={() => setMostrarFeedbackGooglePlay(true)}
          className="w-full rounded-2xl border p-4 mb-4 flex items-center justify-between text-left"
          style={{ borderColor: '#4285F4' + '55', background: CARD }}>
          <div>
            <p className="text-sm font-bold" style={{ color: NAVY }}>Enviar comentarios privados a Google Play</p>
            <p className="text-xs mt-1" style={{ color: TEXT_MUTED }}>Comparte tu experiencia como beta tester</p>
          </div>
          <ExternalLink size={18} style={{ color: '#4285F4' }} />
        </button>

        {/* Notificaciones */}
        {'Notification' in window && !notifActivadas && (
          <button onClick={activarNotificaciones} disabled={activandoNotif}
            className="w-full rounded-2xl py-3 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-70 mb-3"
            style={{ background: CARD, border: '1px solid ' + BORDER, color: NAVY }}>
            <Bell size={16} style={{ color: NAVY }} />
            {activandoNotif ? 'Activando...' : 'Activar notificaciones'}
          </button>
        )}
        {errorNotif && (
          <p role="alert" className="text-xs text-center mb-3" style={{ color: '#DC2626' }}>
            {errorNotif}
          </p>
        )}

        {notificaciones.length > 0 && (
          <div className="rounded-2xl border overflow-hidden mb-4" style={{ borderColor: notifNoLeidas.length > 0 ? '#EF4444' : BORDER }}>
            <div className="px-4 py-3 flex items-center justify-between" style={{ background: notifNoLeidas.length > 0 ? '#FEF2F2' : '#F7F8FA' }}>
              <div className="flex items-center gap-2">
                <Bell size={14} style={{ color: notifNoLeidas.length > 0 ? '#EF4444' : TEXT_MUTED }} />
                <p className="text-xs font-semibold" style={{ color: notifNoLeidas.length > 0 ? '#EF4444' : NAVY }}>
                  Notificaciones {notifNoLeidas.length > 0 ? '(' + notifNoLeidas.length + ')' : ''}
                </p>
              </div>
              <button onClick={marcarTodasLeidas} className="text-xs font-semibold" style={{ color: '#EF4444' }}>Borrar todas</button>
            </div>
            <div className="divide-y" style={{ borderColor: BORDER }}>
              {notificaciones.map((n) => (
                <div key={n.id} className="px-4 py-3 flex items-start gap-3" style={{ background: n.leida ? CARD : '#FFF5F5' }}>
                  <div className="flex-1">
                    <p className="text-xs" style={{ color: n.leida ? TEXT_MUTED : NAVY }}>{n.mensaje}</p>
                    <p className="text-xs mt-1" style={{ color: '#9AA5AE' }}>{new Date(n.creado_en).toLocaleDateString('es-HN')}</p>
                  </div>
                  <button onClick={() => marcarLeida(n.id)} className="text-xs font-semibold flex-shrink-0 px-2 py-1 rounded" style={{ background: '#FEE2E2', color: '#EF4444' }}>Borrar</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Referidos */}
        {REFERIDOS_ACTIVO() && (
          <div className="rounded-2xl border p-4 mb-4" style={{ borderColor: GREEN + '50', background: GREEN + '0D' }}>
            <p className="text-xs font-bold mb-1" style={{ color: '#4A9123' }}>🎉 Programa de referidos — Vigente hasta el 15 de agosto</p>
            <p className="text-xs mb-3" style={{ color: TEXT_MUTED }}>Comparte tu código y gana 1 Enermoneda por cada amigo.</p>
            <div className="flex items-center gap-2 rounded-xl border px-3 py-2.5" style={{ borderColor: GREEN, background: CARD }}>
              <p className="font-mono text-sm font-bold flex-1" style={{ color: NAVY }}>{perfil.numero_tarjeta}</p>
              <button onClick={copiarCodigo} className="flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg"
                style={{ background: copiado ? GREEN : GREEN + '20', color: copiado ? '#fff' : GREEN }}>
                {copiado ? <><Check size={12} /> Copiado</> : <><Copy size={12} /> Copiar</>}
              </button>
            </div>
          </div>
        )}

        {/* Reporte */}
        <div className="mb-4">
          <p className="text-sm font-bold mb-3" style={{ color: NAVY }}>Mi reporte de consumo</p>
          <div className="rounded-2xl border p-4" style={{ borderColor: BORDER, background: CARD }}>
            <div className="flex gap-2">
              <button onClick={() => descargarReporte('semanal')} disabled={generandoReporte}
                className="flex-1 rounded-xl py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 text-white disabled:opacity-50" style={{ background: NAVY }}>
                <Download size={13} /> Esta semana
              </button>
              <button onClick={() => descargarReporte('mensual')} disabled={generandoReporte}
                className="flex-1 rounded-xl py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 text-white disabled:opacity-50" style={{ background: GREEN }}>
                <Download size={13} /> Este mes
              </button>
            </div>
          </div>
        </div>

        {/* Facturas */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-bold" style={{ color: NAVY }}>Mis facturas</p>
            {facturas.length > 3 && (
              <button onClick={() => setVerTodasFacturas(!verTodasFacturas)} className="text-xs font-semibold" style={{ color: GREEN }}>
                {verTodasFacturas ? 'Ver menos' : `Ver todas (${facturas.length})`}
              </button>
            )}
          </div>
          <div className="space-y-2">
            {facturas.length === 0 && <p className="text-sm" style={{ color: '#9AA5AE' }}>Aún no has subido facturas.</p>}
            {(verTodasFacturas ? facturas : facturas.slice(0, 3)).map((f) => {
              const s = ESTADO_STYLES[f.estado]
              const Icon = s.icon
              return (
                <div key={f.id} className="rounded-2xl border p-3" style={{ borderColor: f.estado === 'rechazada' ? '#FCA5A5' : BORDER, background: CARD }}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm" style={{ color: NAVY }}>{f.galones ? f.galones + ' gal' : 'Sin galones'}</p>
                      <p className="text-xs" style={{ color: '#9AA5AE' }}>{new Date(f.creado_en).toLocaleDateString('es-HN')}</p>
                    </div>
                    <span className={'flex items-center gap-1 px-2 py-1 rounded-full text-xs ' + s.bg + ' ' + s.text}>
                      <Icon size={12} /> {s.label}
                    </span>
                  </div>
                  {f.estado === 'rechazada' && f.razon_rechazo && (
                    <div className="mt-2 rounded-xl px-3 py-2" style={{ background: '#FEF2F2' }}>
                      <p className="text-xs font-semibold mb-0.5" style={{ color: '#EF4444' }}>Razón del rechazo:</p>
                      <p className="text-xs" style={{ color: '#7F1D1D' }}>{f.razon_rechazo}</p>
                    </div>
                  )}
                </div>
              )
            })}
            {!verTodasFacturas && facturas.length > 3 && (
              <button onClick={() => setVerTodasFacturas(true)}
                className="w-full py-3 rounded-2xl text-sm font-semibold"
                style={{ background: '#F5F7FA', color: NAVY, border: '1px solid ' + BORDER }}>
                Ver todas las facturas ({facturas.length})
              </button>
            )}
          </div>
        </div>

        {/* Eliminar cuenta */}
        <div className="pt-4" style={{ borderTop: '1px solid #E8EDF2' }}>
          <button onClick={() => { setMostrarEliminarCuenta(true); setConfirmacionTexto('') }}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold"
            style={{ background: '#FEF2F2', color: '#EF4444', border: '1px solid #FCA5A5' }}>
            <Trash2 size={15} /> Eliminar mi cuenta
          </button>
          <p className="text-xs text-center mt-2" style={{ color: '#9AA5AE' }}>Esta acción es permanente y no se puede deshacer</p>
        </div>
      </div>

      {/* Modal opinión sobre la aplicación */}
      {mostrarOpinionApp && (
        <div className="fixed inset-0 flex items-center justify-center z-50 px-5" style={{ background: 'rgba(0,0,0,0.62)' }}>
          <div className="w-full max-w-sm rounded-2xl p-5" style={{ background: CARD, maxHeight: '88dvh', overflowY: 'auto' }}>
            <div className="flex items-center justify-between mb-2"><h3 className="text-base font-bold" style={{ color: NAVY }}>Tu opinión sobre Enerpetrol</h3><button onClick={() => setMostrarOpinionApp(false)} aria-label="Cerrar"><X size={20} style={{ color: TEXT_MUTED }} /></button></div>
            {opinionEnviada ? <div className="py-8 text-center"><CheckCircle2 size={36} style={{ color: GREEN, margin: '0 auto 12px' }} /><p className="font-bold" style={{ color: NAVY }}>¡Gracias por ayudarnos!</p><p className="text-xs mt-1" style={{ color: TEXT_MUTED }}>Tu opinión fue enviada al equipo de Enerpetrol.</p></div> : <>
              <p className="text-xs mb-3" style={{ color: TEXT_MUTED }}>¿Cómo ha sido tu experiencia usando la aplicación?</p>
              <div className="grid grid-cols-4 gap-2 mb-4">{[{v:'malo',e:'😞',l:'Mala'},{v:'regular',e:'😐',l:'Regular'},{v:'bueno',e:'😊',l:'Buena'},{v:'excelente',e:'🤩',l:'Excelente'}].map(x => <button key={x.v} onClick={() => setOpinionValoracion(x.v)} className="rounded-xl py-2 border" style={{ borderColor: opinionValoracion === x.v ? GREEN : BORDER, background: opinionValoracion === x.v ? GREEN + '14' : CARD }}><span className="block text-xl">{x.e}</span><span className="text-[10px]" style={{ color: NAVY }}>{x.l}</span></button>)}</div>
              <label className="block text-xs font-semibold mb-1" style={{ color: NAVY }}>Tipo de comentario</label>
              <select value={opinionTipo} onChange={e => setOpinionTipo(e.target.value)} className="w-full rounded-xl border px-3 py-2.5 text-sm mb-3" style={{ borderColor: BORDER, color: NAVY, background: CARD }}><option value="general">Opinión general</option><option value="sugerencia">Sugerencia de mejora</option><option value="problema">Reportar un problema técnico</option></select>
              <label className="block text-xs font-semibold mb-1" style={{ color: NAVY }}>Cuéntanos tu experiencia</label>
              <textarea value={opinionTexto} onChange={e => setOpinionTexto(e.target.value)} maxLength={2000} rows={4} placeholder="¿Qué te gusta? ¿Qué podemos mejorar? Si encontraste un error, cuéntanos qué pasó…" className="w-full rounded-xl border px-3 py-2.5 text-sm resize-none mb-1" style={{ borderColor: BORDER, color: NAVY, background: CARD }} />
              <p className="text-[10px] text-right mb-3" style={{ color: TEXT_MUTED }}>{opinionTexto.length}/2000</p>
              {errorOpinion && <p role="alert" className="text-xs mb-3" style={{ color: '#DC2626' }}>{errorOpinion}</p>}
              <button onClick={enviarOpinionApp} disabled={enviandoOpinion} className="w-full rounded-xl py-3 text-sm font-bold text-white disabled:opacity-50" style={{ background: GREEN }}>{enviandoOpinion ? 'Enviando…' : 'Enviar opinión a Enerpetrol'}</button>
              <p className="text-[10px] mt-3 text-center" style={{ color: TEXT_MUTED }}>Este comentario llega al equipo de Enerpetrol; no se publica automáticamente en Google Play.</p>
              <a href="https://play.google.com/store/apps/details?id=app.vercel.enerpetrol_app.twa&showAllReviews=true" target="_blank" rel="noopener noreferrer" className="block text-center text-xs font-semibold mt-3" style={{ color: GREEN }}>También puedes valorar Enerpetrol en Google Play</a>
            </>}
          </div>
        </div>
      )}

      {/* Modal instrucciones de feedback privado de Google Play */}
      {mostrarFeedbackGooglePlay && (
        <div className="fixed inset-0 flex items-center justify-center z-50 px-5" style={{ background: 'rgba(0,0,0,0.62)' }}>
          <div className="w-full max-w-sm rounded-2xl p-5" style={{ background: CARD, maxHeight: '88dvh', overflowY: 'auto' }}>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold" style={{ color: NAVY }}>Comentarios privados de la beta</h3>
              <button onClick={() => setMostrarFeedbackGooglePlay(false)} aria-label="Cerrar">
                <X size={20} style={{ color: TEXT_MUTED }} />
              </button>
            </div>
            <div className="rounded-xl p-3 mb-4" style={{ background: '#4285F4' + '12', border: '1px solid #4285F4' + '35' }}>
              <p className="text-xs font-semibold" style={{ color: NAVY }}>
                Este canal es distinto al formulario interno de Enerpetrol.
              </p>
              <p className="text-xs mt-1" style={{ color: TEXT_MUTED }}>
                Google Play recibe tu comentario de forma privada para el equipo desarrollador. No se publica como una reseña ni modifica la calificación pública de la aplicación mientras participas en la prueba cerrada.
              </p>
            </div>
            <p className="text-sm font-bold mb-2" style={{ color: NAVY }}>¿Cómo enviar tu comentario?</p>
            <ol className="list-decimal pl-5 space-y-2 text-xs mb-4" style={{ color: TEXT_MUTED }}>
              <li>Confirma que estás inscrito como tester y que instalaste Enerpetrol desde Google Play.</li>
              <li>Abre la ficha de Enerpetrol en Google Play con la misma cuenta de Google que utilizaste para unirte a la prueba.</li>
              <li>Busca la opción de comentarios privados o feedback para testers y escribe tu experiencia.</li>
              <li>Envía el comentario desde Google Play. El equipo de Enerpetrol podrá revisarlo en Play Console.</li>
            </ol>
            <a href="https://play.google.com/store/apps/details?id=app.vercel.enerpetrol_app.twa" target="_blank" rel="noopener noreferrer"
              className="w-full rounded-xl py-3 text-sm font-bold text-white flex items-center justify-center gap-2"
              style={{ background: '#1A73E8' }}>
              <ExternalLink size={16} /> Abrir Enerpetrol en Google Play
            </a>
            <p className="text-[10px] mt-3 text-center" style={{ color: TEXT_MUTED }}>
              Si Google Play solo te muestra la opción de publicar una reseña, no la envíes como reseña pública: vuelve a comprobar que estás usando la cuenta inscrita en la prueba beta.
            </p>
          </div>
        </div>
      )}

      {/* Modal eliminar cuenta */}
      {mostrarEliminarCuenta && (
        <div className="fixed inset-0 flex items-center justify-center z-50 px-6" style={{ background: 'rgba(0,0,0,0.6)' }}>
          <div className="w-full max-w-sm rounded-2xl p-6" style={{ background: '#fff' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: '#FEF2F2' }}>
                <Trash2 size={18} style={{ color: '#EF4444' }} />
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: NAVY }}>Eliminar cuenta</p>
                <p className="text-xs" style={{ color: TEXT_MUTED }}>Esta acción es permanente</p>
              </div>
            </div>
            <p className="text-xs mb-4" style={{ color: TEXT_MUTED }}>
              Se eliminarán todos tus datos incluyendo tu perfil, facturas, Enermonedas e historial.
            </p>
            <p className="text-xs font-semibold mb-2" style={{ color: NAVY }}>Escribe <span style={{ color: '#EF4444' }}>ELIMINAR</span> para confirmar:</p>
            <input type="text" value={confirmacionTexto} onChange={(e) => setConfirmacionTexto(e.target.value.toUpperCase())}
              placeholder="ELIMINAR"
              className="w-full rounded-xl border px-3 py-2.5 text-sm mb-4 focus:outline-none"
              style={{ borderColor: '#FCA5A5', color: NAVY }} />
            <button onClick={eliminarCuenta} disabled={confirmacionTexto !== 'ELIMINAR' || eliminandoCuenta}
              className="w-full rounded-xl py-3 text-sm font-bold text-white mb-2 disabled:opacity-40"
              style={{ background: '#EF4444' }}>
              {eliminandoCuenta ? 'Eliminando...' : 'Eliminar mi cuenta permanentemente'}
            </button>
            <button onClick={() => { setMostrarEliminarCuenta(false); setConfirmacionTexto('') }}
              className="w-full text-xs text-center py-2" style={{ color: TEXT_MUTED }}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}