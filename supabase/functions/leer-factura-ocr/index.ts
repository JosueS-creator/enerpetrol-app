
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { extraerTokenBearer } from './auth.js'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function responder(
  datos: Record<string, unknown>,
  status = 200
) {
  return new Response(JSON.stringify(datos), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    })
  }

  if (req.method !== 'POST') {
    return responder(
      { galones: null, error: 'method_not_allowed' },
      405
    )
  }

  const token = extraerTokenBearer(req.headers.get('Authorization') || '') || ''
  if (!token) {
    return responder({ galones: null, error: 'unauthorized' }, 401)
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )
  const { data: authData, error: authError } = await supabase.auth.getUser(token)
  if (authError || !authData?.user) {
    return responder({ galones: null, error: 'unauthorized' }, 401)
  }

  const { data: permitido, error: limiteError } = await supabase.rpc(
    'verificar_limite_tarjeta',
    { p_clave: 'ocr:' + authData.user.id, p_max: 10 }
  )
  if (limiteError) {
    console.error('OCR: no se pudo validar el límite de uso')
    return responder({ galones: null, error: 'rate_limit_unavailable' }, 503)
  }
  if (!permitido) {
    return responder({ galones: null, error: 'rate_limit_exceeded' }, 429)
  }

  try {
    const ANTHROPIC_API_KEY =
      Deno.env.get('ANTHROPIC_API_KEY')

    if (!ANTHROPIC_API_KEY) {
      console.error('OCR: falta ANTHROPIC_API_KEY')
      return responder({
        galones: null,
        error: 'ocr_configuration_error',
      })
    }

    let body

    try {
      body = await req.json()
    } catch {
      return responder({
        galones: null,
        error: 'invalid_json',
      })
    }

    const imagenBase64 = body?.imagenBase64

    if (
      typeof imagenBase64 !== 'string' ||
      imagenBase64.length === 0 ||
      imagenBase64.length > 8000000
    ) {
      return responder({
        galones: null,
        error: 'invalid_image',
      })
    }

    // Conservamos el formato JPEG utilizado por la app.
    const imagenLimpia = imagenBase64.replace(
      /^data:image\/jpeg;base64,/i,
      ''
    )

    const response = await fetch(
      'https://api.anthropic.com/v1/messages',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5',
          max_tokens: 256,
          temperature: 0,
          system: [
            'Eres un sistema de lectura de facturas de combustible de Honduras.',
            'Tu única tarea es identificar la cantidad de combustible comprada.',
            'Responde exclusivamente con un objeto JSON válido.',
            'No escribas explicaciones, títulos ni Markdown.',
            'El formato obligatorio es {"galones":9.67}.',
            'Si no puedes identificar la cantidad, responde {"galones":null}.',
            'No inventes cantidades.',
          ].join(' '),
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: 'image/jpeg',
                    data: imagenLimpia,
                  },
                },
                {
                  type: 'text',
                  text: [
                    'Lee esta factura de gasolinera.',
                    'Identifica la cantidad de combustible suministrada.',
                    'Busca campos como galones, gal, litros, lts o cantidad.',
                    'Si la cantidad está en litros, divide entre 3.785.',
                    'Si ya está en galones, conserva ese valor.',
                    'No confundas precio por galón, importe total,',
                    'descuento ni número de factura con cantidad.',
                    'Devuelve únicamente JSON con el campo galones.',
                    'Redondea el resultado a dos decimales.',
                  ].join(' '),
                },
              ],
            },
          ],
        }),
      }
    )

    if (!response.ok) {
      console.error(
        'OCR: error Anthropic HTTP',
        response.status
      )

      return responder({
        galones: null,
        error: 'ocr_provider_error',
      })
    }

    const data = await response.json()

    const texto = data.content
      ?.filter((bloque: { type: string }) =>
        bloque.type === 'text'
      )
      .map((bloque: { text: string }) => bloque.text)
      .join('')
      .trim() ?? ''

    let resultado: unknown

    try {
      resultado = JSON.parse(texto)
    } catch {
      // Compatibilidad con respuestas ocasionales
      // encerradas en bloques Markdown.
      const bloqueJson = texto.match(
        /```(?:json)?\s*(\{[\s\S]*?\})\s*```/i
      )

      if (bloqueJson) {
        try {
          resultado = JSON.parse(bloqueJson[1])
        } catch {
          resultado = null
        }
      }
    }

    if (
      !resultado ||
      typeof resultado !== 'object' ||
      !('galones' in resultado)
    ) {
      console.warn('OCR: respuesta no estructurada')

      return responder({
        galones: null,
        error: 'ocr_invalid_response',
      })
    }

    const valor = (
      resultado as { galones: unknown }
    ).galones

    if (valor === null || valor === undefined) {
      return responder({ galones: null })
    }

    let numero: number

    if (typeof valor === 'number') {
      numero = valor
    } else if (
      typeof valor === 'string' &&
      /^\d+(?:[.,]\d{1,2})?$/.test(valor.trim())
    ) {
      numero = Number(valor.trim().replace(',', '.'))
    } else {
      return responder({
        galones: null,
        error: 'ocr_invalid_quantity',
      })
    }

    if (
      !Number.isFinite(numero) ||
      numero <= 0 ||
      numero > 1000
    ) {
      return responder({
        galones: null,
        error: 'ocr_invalid_quantity',
      })
    }

    const galones = numero.toFixed(2)

    console.log('OCR: lectura completada')

    return responder({ galones })

  } catch (err) {
    console.error(
      'OCR: error inesperado',
      err instanceof Error ? err.message : 'unknown'
    )

    return responder({
      galones: null,
      error: 'ocr_unexpected_error',
    })
  }
})
