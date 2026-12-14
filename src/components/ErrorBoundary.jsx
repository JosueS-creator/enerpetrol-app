import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('Enerpetrol render error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <main style={{
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 14,
          padding: 28,
          textAlign: 'center',
          color: '#fff',
          background: 'linear-gradient(155deg, #0A1620 0%, #0F2A4A 50%, #1A3D6B 100%)',
          fontFamily: 'Arial, sans-serif',
        }}>
          <div style={{ fontSize: 22, fontWeight: 800 }}>ENERPETROL</div>
          <p style={{ maxWidth: 300, lineHeight: 1.5, color: 'rgba(255,255,255,.8)' }}>
            Tuvimos un problema al cargar la aplicación. Tu información no se ha eliminado.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              border: 0,
              borderRadius: 12,
              padding: '13px 22px',
              background: '#5BAE2F',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Volver a intentar
          </button>
        </main>
      )
    }

    return this.props.children
  }
}
