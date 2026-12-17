import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Evita una pantalla completamente blanca si React falla al renderizar.
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[Enerpetrol] Error de renderizado:', error, info)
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
          <p style={{ maxWidth: 420, color: 'rgba(255,255,255,.75)', lineHeight: 1.5 }}>
            Recarga la página. Si el problema continúa, comparte este mensaje con soporte:
          </p>
          <pre style={{
            maxWidth: '100%', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap',
            padding: 12, marginTop: 12, borderRadius: 10,
            background: 'rgba(255,255,255,.08)', color: '#B9E58A', fontSize: 12,
          }}>{String(this.state.error?.message || this.state.error)}</pre>
          <button onClick={() => window.location.reload()} style={{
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
