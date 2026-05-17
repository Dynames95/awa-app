import { fetchAllArticulos } from '@/lib/chess-client'

function extraer(arts: Awaited<ReturnType<typeof fetchAllArticulos>>) {
  const categoriasSet = new Set<string>()
  const marcasSet = new Set<string>()
  for (const art of arts) {
    for (const ag of art.eAgrupaciones ?? []) {
      if (ag.desFormaAgrupar === 'GENERICO') categoriasSet.add(ag.desAgrupacion)
      if (ag.desFormaAgrupar === 'MARCA') marcasSet.add(ag.desAgrupacion)
    }
  }
  return {
    categorias: [...categoriasSet].sort(),
    marcas: [...marcasSet].sort(),
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const categoriaFilter = searchParams.get('categoria')
    const marcaFilter = searchParams.get('marca')

    const todos = await fetchAllArticulos()

    if (categoriaFilter) {
      // Solo los artículos de esa categoría → extraer sus marcas
      const enCategoria = todos.filter(art =>
        art.eAgrupaciones?.some(
          ag => ag.desFormaAgrupar === 'GENERICO' && ag.desAgrupacion === categoriaFilter
        )
      )
      return Response.json({ marcas: extraer(enCategoria).marcas })
    }

    if (marcaFilter) {
      // Solo los artículos de esa marca → extraer sus categorías
      const enMarca = todos.filter(art =>
        art.eAgrupaciones?.some(
          ag => ag.desFormaAgrupar === 'MARCA' && ag.desAgrupacion === marcaFilter
        )
      )
      return Response.json({ categorias: extraer(enMarca).categorias })
    }

    return Response.json(extraer(todos))
  } catch (err) {
    return Response.json(
      { error: (err as Error).message },
      { status: 500 }
    )
  }
}
