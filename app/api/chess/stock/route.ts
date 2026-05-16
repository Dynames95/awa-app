import { chessGet } from '@/lib/chess-client'
import type { StockArticulo } from '@/types'

interface StockResponse {
  dsStockFisicoApi: {
    dsStock: StockArticulo[]
  }
}

function fechastock(date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const yyyy = date.getFullYear()
  return `${dd}-${mm}-${yyyy}`
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const idDeposito = searchParams.get('idDeposito') ?? process.env.CHESS_ID_DEPOSITO ?? ''

    if (!idDeposito) {
      return Response.json({ error: 'idDeposito requerido' }, { status: 400 })
    }

    const data = await chessGet<StockResponse>('/stock/', {
      idDeposito,
      fechastock: fechastock(),
    })

    return Response.json(data.dsStockFisicoApi.dsStock)
  } catch (err) {
    return Response.json(
      { error: (err as Error).message },
      { status: 500 }
    )
  }
}
