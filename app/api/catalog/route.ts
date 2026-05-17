import { chessGet, fetchAllArticulos } from '@/lib/chess-client'
import { getPrecios, getPromociones } from '@/lib/sharepoint-client'
import { getPrecio } from '@/lib/price-engine'
import { aplicarPromociones } from '@/lib/promo-engine'
import { indexarStock } from '@/lib/stock-engine'
import type { StockArticulo, ArticuloCatalogo, Agrupacion } from '@/types'

const DES_FORMA_CATEGORIA = 'GENERICO'
const DES_FORMA_MARCA = 'MARCA'

function matchAgrupacion(
  agrupaciones: Agrupacion[] | undefined,
  desFormaAgrupar: string,
  desAgrupacion: string,
): boolean {
  return (
    agrupaciones?.some(
      a =>
        a.desFormaAgrupar === desFormaAgrupar &&
        a.desAgrupacion.toLowerCase() === desAgrupacion
    ) ?? false
  )
}

interface StockResponse {
  dsStockFisicoApi: { dsStock: StockArticulo[] }
}

function fechastockHoy(): string {
  const d = new Date()
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${dd}-${mm}-${d.getFullYear()}`
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const idListaPrecio = Number(searchParams.get('idListaPrecio'))

    if (!idListaPrecio) {
      return Response.json({ error: 'idListaPrecio requerido' }, { status: 400 })
    }

    const categoriaFilter = searchParams.get('categoria')?.trim().toLowerCase()
    const marcaFilter = searchParams.get('marca')?.trim().toLowerCase()
    const busquedaFilter = searchParams.get('busqueda')?.trim().toLowerCase()

    const idDeposito = process.env.CHESS_ID_DEPOSITO ?? ''

    const [articulosTodos, stockRaw, precios, promociones] = await Promise.all([
      fetchAllArticulos(),
      chessGet<StockResponse>('/stock/', { idDeposito, fechastock: fechastockHoy() }),
      getPrecios(),
      getPromociones(),
    ])

    const articulos = articulosTodos.filter(a => a.visibleMobile)
    const stockMap = indexarStock(stockRaw.dsStockFisicoApi.dsStock)

    const promoMap = new Map<number, typeof promociones>()
    for (const promo of promociones) {
      if (!promoMap.has(promo.idArticulo)) promoMap.set(promo.idArticulo, [])
      promoMap.get(promo.idArticulo)!.push(promo)
    }

    const catalogo: ArticuloCatalogo[] = []

    for (const articulo of articulos) {
      const stock = stockMap.get(articulo.idArticulo) ?? {
        idArticulo: articulo.idArticulo,
        cantBultos: 0,
        cantUnidades: 0,
      }

      const precio = getPrecio(precios, articulo.idArticulo, idListaPrecio)
      if (!precio) continue

      const promosList = promoMap.get(articulo.idArticulo) ?? []
      const refCantidad = Math.max(articulo.minimoVenta, 1)
      const promoResult = aplicarPromociones(
        promosList,
        refCantidad,
        precio.precioBulto,
        articulo.unidadesBulto,
      )

      catalogo.push({
        articulo,
        stock,
        precio,
        promociones: promosList,
        precioEfectivo: promoResult.precioEfectivo,
        unidadesBonus: promoResult.unidadesBonus,
      })
    }

    let resultado = catalogo

    if (categoriaFilter) {
      resultado = resultado.filter(item =>
        matchAgrupacion(item.articulo.eAgrupaciones, DES_FORMA_CATEGORIA, categoriaFilter)
      )
    }

    if (marcaFilter) {
      resultado = resultado.filter(item =>
        matchAgrupacion(item.articulo.eAgrupaciones, DES_FORMA_MARCA, marcaFilter)
      )
    }

    if (busquedaFilter) {
      resultado = resultado.filter(item =>
        item.articulo.desArticulo.toLowerCase().includes(busquedaFilter)
      )
    }


    return Response.json(resultado)
  } catch (err) {
    return Response.json(
      { error: (err as Error).message },
      { status: 500 }
    )
  }
}
