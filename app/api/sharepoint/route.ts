import { getPrecios, getPromociones } from '@/lib/sharepoint-client'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const recurso = searchParams.get('recurso') // 'precios' | 'promociones'

    if (recurso === 'precios') {
      const precios = await getPrecios()
      return Response.json(precios)
    }

    if (recurso === 'promociones') {
      const promos = await getPromociones()
      return Response.json(promos)
    }

    // Sin filtro: devuelve ambos
    const [precios, promociones] = await Promise.all([getPrecios(), getPromociones()])
    return Response.json({ precios, promociones })
  } catch (err) {
    return Response.json(
      { error: (err as Error).message },
      { status: 500 }
    )
  }
}
