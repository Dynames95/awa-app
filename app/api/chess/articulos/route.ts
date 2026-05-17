import { fetchAllArticulos } from '@/lib/chess-client'

export async function GET() {
  try {
    const todos = await fetchAllArticulos()
    const visibles = todos.filter(a => a.visibleMobile)

    // Primeros 2 artículos completos (con eAgrupaciones) para referencia de idFormaAgrupar
    const _muestra = todos.slice(0, 2)

    return Response.json({ articulos: visibles, _muestra })
  } catch (err) {
    return Response.json(
      { error: (err as Error).message },
      { status: 500 }
    )
  }
}
