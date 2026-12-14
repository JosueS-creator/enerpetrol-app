import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)

// Registrar y comprobar actualizaciones de la PWA.
// Si se activa una versión nueva sobre una ya controlada, recargar una sola vez.
if ('serviceWorker' in navigator) {
  const yaControlada = Boolean(navigator.serviceWorker.controller)

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (yaControlada && !window.__enerpetrolSwReloaded) {
      window.__enerpetrolSwReloaded = true
      window.location.reload()
    }
  })

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      .then((registration) => registration.update())
      .catch((error) => console.error('No se pudo actualizar el Service Worker:', error))
  })
}
