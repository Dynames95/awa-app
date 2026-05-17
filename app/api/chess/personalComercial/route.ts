import { chessGet } from '@/lib/chess-client'

interface PersonalComercialItem {
  idPersonal: number
  desPersonal: string
  idFuerzaVentas: number
  desFuerzaVentas: string
  cargo: string
  tipoVenta: string
  domicilio: string
  telefono: string
}

interface PersonalComercialResponse {
  PersonalComercial: {
    ePersCom: PersonalComercialItem[]
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const idFuerzaVentas = searchParams.get('idFuerzaVentas')

    const data = await chessGet<PersonalComercialResponse>('/personalComercial/')
    let todos = data?.PersonalComercial?.ePersCom ?? []

    if (idFuerzaVentas) {
      todos = todos.filter(p => String(p.idFuerzaVentas) === idFuerzaVentas)
    }

    return Response.json(todos)
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 500 })
  }
}
