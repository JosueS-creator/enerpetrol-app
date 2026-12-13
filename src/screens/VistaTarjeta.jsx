import React, { useEffect, useState } from 'react'
import { CreditCard, AlertCircle } from 'lucide-react'
import { supabase } from '../supabaseClient'
import TarjetaDigital from '../components/TarjetaDigital'
import { BORDER, CARD, NAVY, TEXT_MUTED } from '../theme'

export default function VistaTarjeta({ usuario, darkMode }) {
  const [perfil, setPerfil] = useState(null)
  const [cargando, setCargando] = useState(true)
  const fondo = darkMode ? '#101820' : CARD
  const texto = darkMode ? '#E6EDF3' : NAVY
  const muted = darkMode ? '#8B949E' : TEXT_MUTED

  useEffect(() => {
    let vigente = true
    supabase.from('perfiles').select('*').eq('id', usuario.id).single()
      .then(({ data }) => {
        if (vigente) {
          setPerfil(data || null)
          setCargando(false)
        }
      })
    return () => { vigente = false }
  }, [usuario.id])

  return (
    <div style={{ padding: 18 }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CreditCard size={20} color="#5BAE2F" />
          <h1 style={{ fontSize: 20, fontWeight: 800, color: texto }}>Mi tarjeta digital</h1>
        </div>
        <p style={{ fontSize: 12, color: muted, marginTop: 5 }}>Tenla lista antes de llegar a una estación que la acepta.</p>
      </div>
      {cargando ? (
        <p style={{ fontSize: 13, color: muted }}>Cargando tu tarjeta…</p>
      ) : perfil ? (
        <>
          <div style={{ background: fondo, border: '1px solid ' + (darkMode ? '#30363D' : BORDER), borderRadius: 22, padding: 12 }}>
            <TarjetaDigital cliente={perfil} />
          </div>
          <div style={{ marginTop: 14, padding: 14, borderRadius: 14, background: darkMode ? '#1B2732' : '#F0F7EE', color: texto }}>
            <p style={{ fontSize: 12, fontWeight: 700 }}>Importante</p>
            <p style={{ fontSize: 12, lineHeight: 1.5, marginTop: 4, color: muted }}>
              Presenta esta tarjeta antes de comenzar a cargar combustible. Algunas estaciones requieren tarjeta física; Enerpetrol te indicará cuál necesitas según la estación que consultes.
            </p>
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: muted }}>
          <AlertCircle size={18} />
          <p style={{ fontSize: 13 }}>No pudimos cargar tu tarjeta. Intenta nuevamente.</p>
        </div>
      )}
    </div>
  )
}
