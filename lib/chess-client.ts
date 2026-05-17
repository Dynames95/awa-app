import type { Articulo } from '@/types'

const BASE_URL = `${process.env.CHESS_BASE_URL}/web/api/chess/v1`

let sessionId: string | null = null

async function login(): Promise<string> {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      usuario: process.env.CHESS_USER,
      password: process.env.CHESS_PASSWORD,
    }),
  })

  if (!res.ok) throw new Error(`Chess login failed: ${res.status}`)

  // El servidor devuelve { sessionId: "JSESSIONID=...", expires: 3600 }
  const data = await res.json() as { sessionId: string }
  if (!data.sessionId) throw new Error('No sessionId in Chess login response')

  // sessionId ya viene con el formato "JSESSIONID=<token>"
  return data.sessionId
}

async function getSession(): Promise<string> {
  if (!sessionId) sessionId = await login()
  return sessionId
}

export async function chessGet<T>(path: string, params?: Record<string, string>): Promise<T> {
  const sid = await getSession()

  const url = new URL(`${BASE_URL}${path}`)
  if (params) {
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  }

  const res = await fetch(url.toString(), {
    headers: { Cookie: sid, Accept: 'application/json' },
  })

  if (res.status === 401) {
    // Session expirada — re-autenticar una vez
    sessionId = null
    const newSid = await getSession()
    const retry = await fetch(url.toString(), {
      headers: { Cookie: newSid, Accept: 'application/json' },
    })
    if (!retry.ok) throw new Error(`Chess API error after re-auth: ${retry.status}`)
    return retry.json() as Promise<T>
  }

  if (!res.ok) throw new Error(`Chess API error: ${res.status} ${path}`)
  return res.json() as Promise<T>
}

interface ArticulosERP {
  Articulos: { eArticulos: Articulo[] }
}

export async function fetchAllArticulos(): Promise<Articulo[]> {
  const all: Articulo[] = []

  for (let nroLote = 1; nroLote <= 20; nroLote++) {
    const data = await chessGet<ArticulosERP>('/articulos/', {
      articulo: '',
      nroLote: String(nroLote),
      anulado: 'false',
    })

    const page = data?.Articulos?.eArticulos
    if (!Array.isArray(page) || page.length === 0) {
      console.log(`[fetchAllArticulos] lote ${nroLote}: fin`)
      break
    }

    console.log(`[fetchAllArticulos] lote ${nroLote}: ${page.length} artículos`)
    all.push(...page)
  }

  console.log(`[fetchAllArticulos] total: ${all.length} artículos`)
  return all
}
