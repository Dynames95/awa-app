import { chessGet } from '@/lib/chess-client'

interface VentaLinea {
  idDocumento: string
  dsDocumento: string
  letra: string
  serie: number
  nrodoc: number
  anulado: string
  fechaComprobate: string
  idCliente: number
  idArticulo: number
  dsArticulo: string
  cantidadSolicitada: number
  precioUnitarioNeto: number
  subtotalFinal: number
}

interface VentasResponse {
  dsReporteComprobantesApi: {
    VentasResumen: VentaLinea[]
  }
}

export interface VentaAgrupada {
  key: string
  idDocumento: string
  dsDocumento: string
  letra: string
  serie: number
  nrodoc: number
  fecha: string
  anulado: boolean
  articulos: { dsArticulo: string; cantidad: number; precioUnitarioNeto: number }[]
  subtotalFinal: number
}

export interface DashboardLinea {
  idArticulo: number
  dsArticulo: string
  cantidadSolicitada: number
  subtotalFinal: number
  fechaComprobate: string
}

function isoDate(d: Date): string {
  return d.toISOString().split('T')[0]
}

function rangos(n: number): Array<{ desde: string; hasta: string }> {
  const hoy = new Date()
  return Array.from({ length: n }, (_, i) => {
    const hasta = new Date(hoy)
    hasta.setDate(hasta.getDate() - i * 30)
    const desde = new Date(hoy)
    desde.setDate(desde.getDate() - (i + 1) * 30 + 1)
    return { desde: isoDate(desde), hasta: isoDate(hasta) }
  })
}

async function fetchRango(rango: { desde: string; hasta: string }): Promise<VentaLinea[]> {
  return chessGet<VentasResponse>('/ventas/', {
    fechaDesde: rango.desde,
    fechaHasta: rango.hasta,
    detallado: 'true',
  })
    .then(d => d?.dsReporteComprobantesApi?.VentasResumen ?? [])
    .catch(() => [])
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const idCliente = searchParams.get('idCliente') ? Number(searchParams.get('idCliente')) : null
    const modo = searchParams.get('modo') ?? 'ultimas'

    if (modo === 'dashboard') {
      // 6 meses en paralelo, sin corte anticipado
      const lineasPorRango = await Promise.all(rangos(6).map(fetchRango))
      const todas = lineasPorRango.flat()
      const filtradas: DashboardLinea[] = (
        idCliente !== null ? todas.filter(l => l.idCliente === idCliente) : todas
      )
        .filter(l => l.anulado !== 'SI')
        .map(l => ({
          idArticulo: l.idArticulo,
          dsArticulo: l.dsArticulo,
          cantidadSolicitada: l.cantidadSolicitada,
          subtotalFinal: l.subtotalFinal,
          fechaComprobate: l.fechaComprobate,
        }))
      return Response.json(filtradas)
    }

    // modo=ultimas (default): secuencial, corte a 10 comprobantes únicos
    const todasLineas: VentaLinea[] = []
    const comprobantesUnicos = new Set<string>()

    for (const rango of rangos(3)) {
      const lineas = await fetchRango(rango)
      const filtradas = idCliente !== null ? lineas.filter(l => l.idCliente === idCliente) : lineas

      for (const l of filtradas) {
        comprobantesUnicos.add(`${l.idDocumento}-${l.serie}-${l.nrodoc}`)
        todasLineas.push(l)
      }

      if (comprobantesUnicos.size >= 10) break
    }

    const mapa = new Map<string, VentaAgrupada>()
    for (const l of todasLineas) {
      const key = `${l.idDocumento}-${l.serie}-${l.nrodoc}`
      if (!mapa.has(key)) {
        mapa.set(key, {
          key,
          idDocumento: l.idDocumento,
          dsDocumento: l.dsDocumento,
          letra: l.letra,
          serie: l.serie,
          nrodoc: l.nrodoc,
          fecha: l.fechaComprobate,
          anulado: l.anulado === 'SI',
          articulos: [],
          subtotalFinal: 0,
        })
      }
      const v = mapa.get(key)!
      v.articulos.push({
        dsArticulo: l.dsArticulo,
        cantidad: l.cantidadSolicitada,
        precioUnitarioNeto: l.precioUnitarioNeto,
      })
      v.subtotalFinal += l.subtotalFinal
    }

    const ventas = [...mapa.values()]
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .slice(0, 10)

    return Response.json(ventas)
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 500 })
  }
}
