import { chessGet } from '@/lib/chess-client'
import { getPrecios, getPromociones } from '@/lib/sharepoint-client'
import { getPrecio } from '@/lib/price-engine'
import { aplicarPromociones } from '@/lib/promo-engine'
import { indexarStock } from '@/lib/stock-engine'
import type { Articulo, StockArticulo, ArticuloCatalogo } from '@/types'

interface ArticulosResponse {
  Articulos: { eArticulos: Articulo[] }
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

    const idDeposito = process.env.CHESS_ID_DEPOSITO ?? ''

    const [articulosRaw, stockRaw, precios, promociones] = await Promise.all([
      chessGet<ArticulosResponse>('/articulos/', { articulo: '', nroLote: '', anulado: 'false' }),
      chessGet<StockResponse>('/stock/', { idDeposito, fechastock: fechastockHoy() }),
      getPrecios(),
      getPromociones(),
    ])

    const articulos = articulosRaw.Articulos.eArticulos.filter(a => a.visibleMobile)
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

    return Response.json(catalogo)
  } catch (err) {
    return Response.json(
      { error: (err as Error).message },
      { status: 500 }
    )
  }
}
