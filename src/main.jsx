import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { isChunkFailure, readEntry, fetchLatestEntry, recoverChunkFailure } from './utils/chunkRecovery.js'

// Vite emits this event when a dynamic import or its preload fails. Preserve
// the normal error propagation to React; do not suppress a failure or reload
// merely because an asset could not be downloaded.
const preloadErrors = new WeakSet()
window.addEventListener('vite:preloadError', event => {
  if (event.payload && (typeof event.payload === 'object' || typeof event.payload === 'function')) preloadErrors.add(event.payload)
})
const wasPreloadError = error => !!error && typeof error === 'object' && preloadErrors.has(error)


// Evita una pantalla completamente blanca si React falla al renderizar.
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null, recovery: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[Enerpetrol] Error de renderizado:', error, info)
    const preloadFailure = wasPreloadError(error)
    if (!isChunkFailure(error, preloadFailure) || this.state.recovery) return
    // OAuth callback URLs must not be automatically replayed.
    const authCallback = /(?:[?&#])(?:code|access_token|refresh_token|error_description)=/i.test(window.location.search + window.location.hash)
    this.setState({ recovery: 'checking' })
    let storage
    try { storage = window.sessionStorage } catch { /* no automatic reload */ }
    const origin = window.location.origin
    void recoverChunkFailure(error, {
      preloadFailure, origin, currentEntry: readEntry(document, origin),
      storage: authCallback ? null : storage,
      online: navigator.onLine !== false,
      fetchLatest: () => fetchLatestEntry({
        origin, fetcher: window.fetch.bind(window),
        parseHtml: html => new DOMParser().parseFromString(html, 'text/html'),
      }),
      reload: () => window.location.reload(),
    }).then(recovery => this.setState({ recovery }))
  }

  render() {
    if (this.state.error) {
      return (
        <main style={{
          minHeight: '100dvh', display: 'flex', flexDirection: 'column',
          justifyContent: 'center', alignItems: 'center', padding: 24,
          background: 'linear-gradient(155deg, #0A1620 0%, #0F2A4A 50%, #1A3D6B 100%)',
          color: '#fff', textAlign: 'center', fontFamily: 'Arial, sans-serif',
        }}>
          <h1 style={{ fontSize: 22, marginBottom: 12 }}>Enerpetrol tuvo un problema al iniciar</h1>
          <p role="status" style={{ maxWidth: 420, color: 'rgba(255,255,255,.75)', lineHeight: 1.5 }}>
            {this.state.recovery === 'checking' ? 'Comprobando si hay una actualización disponible…'
              : this.state.recovery === 'reloading' ? 'Actualizando Enerpetrol sin cerrar sesión.'
              : this.state.recovery === 'offline' ? 'No hay conexión. Vuelve a conectarte y pulsa Recargar.'
              : this.state.recovery ? 'No se pudo cargar una parte de la aplicación. Pulsa Recargar para volver a intentarlo.'
              : 'Recarga la página. Si el problema continúa, comparte este mensaje con soporte:'}
          </p>
          <pre style={{
            maxWidth: '100%', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap',
            padding: 12, marginTop: 12, borderRadius: 10,
            background: 'rgba(255,255,255,.08)', color: '#B9E58A', fontSize: 12,
          }}>{String(this.state.error?.message || this.state.error)}</pre>
          <button disabled={this.state.recovery === 'checking' || this.state.recovery === 'reloading'} onClick={() => window.location.reload()} style={{
            marginTop: 18, border: 0, borderRadius: 10, padding: '12px 20px',
            background: '#5BAE2F', color: '#fff', fontWeight: 700, cursor: 'pointer',
          }}>Recargar</button>
        </main>
      )
    }
    return this.props.children
  }
}

const rootElement = document.getElementById('root')

if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </React.StrictMode>,
  )
} else {
  console.error('[Enerpetrol] No se encontró el elemento #root en index.html')
}

// El registro PWA nunca debe impedir que la interfaz se muestre.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('[Enerpetrol] No se pudo registrar el service worker:', error)
    })
  })
}
