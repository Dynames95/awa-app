import { chessGet } from '@/lib/chess-client'
import type { Articulo } from '@/types'

interface ArticulosResponse {
  Articulos: {
    eArticulos: Articulo[]
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const articulo = searchParams.get('articulo') ?? ''
    const nroLote = searchParams.get('nroLote') ?? ''
    const anulado = searchParams.get('anulado') ?? 'false'

    const data = await chessGet<ArticulosResponse>('/articulos/', { articulo, nroLote, anulado })
    const visibles = data.Articulos.eArticulos.filter(a => a.visibleMobile)

    return Response.json(visibles)
  } catch (err) {
    return Response.json(
      { error: (err as Error).message },
      { status: 500 }
    )
  }
}
