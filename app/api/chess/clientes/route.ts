import { chessGet } from '@/lib/chess-client'
import type { Cliente } from '@/types'

interface ClientesResponse {
  Clientes: {
    eClientes: Cliente[]
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const cliente = searchParams.get('cliente') ?? ''
    const sucursal = searchParams.get('sucursal') ?? ''
    const anulado = searchParams.get('anulado') ?? 'false'

    const data = await chessGet<ClientesResponse>('/clientes/', { cliente, sucursal, anulado })
    const activos = data.Clientes.eClientes.filter(c => !c.anulado)

    return Response.json(activos)
  } catch (err) {
    return Response.json(
      { error: (err as Error).message },
      { status: 500 }
    )
  }
}
