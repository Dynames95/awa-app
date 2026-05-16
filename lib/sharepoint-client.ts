import type { PrecioArticulo, Promocion } from '@/types'
import { mockPrecios, mockPromociones } from './mock-data'

const TENANT_ID = process.env.AZURE_TENANT_ID!
const CLIENT_ID = process.env.AZURE_CLIENT_ID!
const CLIENT_SECRET = process.env.AZURE_CLIENT_SECRET!
const SITE_ID = process.env.SHAREPOINT_SITE_ID!
const PRECIOS_FILE_ID = process.env.SHAREPOINT_PRECIOS_FILE_ID!
const PROMOCIONES_FILE_ID = process.env.SHAREPOINT_PROMOCIONES_FILE_ID!

const GRAPH_BASE = 'https://graph.microsoft.com/v1.0'

let accessToken: string | null = null
let tokenExpiry = 0

async function getAccessToken(): Promise<string> {
  if (accessToken && Date.now() < tokenExpiry - 60_000) return accessToken

  const res = await fetch(
    `https://login.microsoftonline.com/${TENANT_ID}/oauth2/v2.0/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        scope: 'https://graph.microsoft.com/.default',
      }),
    }
  )

  if (!res.ok) throw new Error(`MS Graph auth failed: ${res.status}`)

  const data = await res.json()
  accessToken = data.access_token as string
  tokenExpiry = Date.now() + (data.expires_in as number) * 1000
  return accessToken
}

async function readExcelRows(fileId: string): Promise<Record<string, unknown>[]> {
  const token = await getAccessToken()

  // Obtener el nombre de la primera hoja
  const wsRes = await fetch(
    `${GRAPH_BASE}/sites/${SITE_ID}/drive/items/${fileId}/workbook/worksheets`,
    { headers: { Authorization: `Bearer ${token}` } }
  )
  if (!wsRes.ok) throw new Error(`Graph worksheets error: ${wsRes.status}`)
  const wsData = await wsRes.json()
  const sheetName = (wsData.value[0] as { name: string }).name

  // Leer el rango usado (primera fila = encabezados)
  const rangeRes = await fetch(
    `${GRAPH_BASE}/sites/${SITE_ID}/drive/items/${fileId}/workbook/worksheets/${encodeURIComponent(sheetName)}/usedRange`,
    { headers: { Authorization: `Bearer ${token}` } }
  )
  if (!rangeRes.ok) throw new Error(`Graph usedRange error: ${rangeRes.status}`)
  const rangeData = await rangeRes.json()

  const [headerRow, ...dataRows] = rangeData.values as unknown[][]
  const headers = (headerRow as unknown[]).map(h => String(h).trim())

  return dataRows.map(row =>
    Object.fromEntries(headers.map((h, i) => [h, (row as unknown[])[i]]))
  )
}

function parseDate(val: unknown): Date | null {
  if (!val || val === '') return null
  return new Date(String(val))
}

function isVigente(row: Record<string, unknown>): boolean {
  const hoy = new Date()
  const desde = parseDate(row['vigenciaDesde'])
  const hasta = parseDate(row['vigenciaHasta'])
  if (desde && desde > hoy) return false
  if (hasta && hasta < hoy) return false
  return true
}

export async function getPrecios(): Promise<PrecioArticulo[]> {
  if (!process.env.AZURE_TENANT_ID) return mockPrecios

  const rows = await readExcelRows(PRECIOS_FILE_ID)

  return rows
    .filter(row => String(row['activo']).toUpperCase() === 'SI' && isVigente(row))
    .map(row => ({
      idArticulo: Number(row['idArticulo']),
      idListaPrecio: Number(row['idListaPrecio']),
      precioBulto: Number(row['precioBulto']),
      precioUnidad: Number(row['precioUnidad']),
    }))
}

export async function getPromociones(): Promise<Promocion[]> {
  if (!process.env.AZURE_TENANT_ID) return mockPromociones

  const rows = await readExcelRows(PROMOCIONES_FILE_ID)

  return rows
    .filter(row => String(row['activo']).toUpperCase() === 'SI' && isVigente(row))
    .map(row => ({
      idPromocion: Number(row['idPromocion']),
      idArticulo: Number(row['idArticulo']),
      tipoPromo: String(row['tipoPromo']) as Promocion['tipoPromo'],
      descripcion: String(row['descripcion']),
      cantidadMinima: Number(row['cantidadMinima']),
      cantidadBonificada: Number(row['cantidadBonificada']),
      porcentajeDescuento: Number(row['porcentajeDescuento']),
      vigenciaDesde: String(row['vigenciaDesde']),
      vigenciaHasta: row['vigenciaHasta'] ? String(row['vigenciaHasta']) : undefined,
      activo: true,
    }))
}
