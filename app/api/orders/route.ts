import { appendPedido } from '@/lib/sheets-client'
import { getPrecios, getPromociones } from '@/lib/sharepoint-client'
import { getPrecio } from '@/lib/price-engine'
import { aplicarPromociones, calcularSubtotalNeto } from '@/lib/promo-engine'
import type { Pedido, LineaPedido } from '@/types'

interface OrderRequestLine {
  idArticulo: number
  desArticulo: string
  cantBultos: number
  cantUnidades: number
  unidadesBulto: number
}

interface OrderRequest {
  idPedido: string
  idCliente: number
  nombreCliente: string
  idListaPrecio: number
  lineas: OrderRequestLine[]
  observaciones?: string
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as OrderRequest

    const { idPedido, idCliente, nombreCliente, idListaPrecio, lineas, observaciones } = body

    if (!idPedido || !idCliente || !idListaPrecio || !lineas?.length) {
      return Response.json({ error: 'Datos del pedido incompletos' }, { status: 400 })
    }

    // Obtener precios y promos vigentes del lado servidor para recalcular
    const [precios, promociones] = await Promise.all([getPrecios(), getPromociones()])

    const promoMap = new Map<number, typeof promociones>()
    for (const promo of promociones) {
      if (!promoMap.has(promo.idArticulo)) promoMap.set(promo.idArticulo, [])
      promoMap.get(promo.idArticulo)!.push(promo)
    }

    const lineasCalculadas: LineaPedido[] = []

    for (const linea of lineas) {
      const precio = getPrecio(precios, linea.idArticulo, idListaPrecio)
      if (!precio) {
        return Response.json(
          { error: `Sin precio para artículo ${linea.idArticulo} en lista ${idListaPrecio}` },
          { status: 422 }
        )
      }

      const promosList = promoMap.get(linea.idArticulo) ?? []
      const promoResult = aplicarPromociones(
        promosList,
        linea.cantBultos,
        precio.precioBulto,
        linea.unidadesBulto,
      )

      const subtotalNeto = calcularSubtotalNeto(
        linea.cantBultos,
        precio.precioBulto,
        promoResult.bonificacion,
      )

      lineasCalculadas.push({
        idArticulo: linea.idArticulo,
        desArticulo: linea.desArticulo,
        cantBultos: linea.cantBultos,
        cantUnidades: linea.cantUnidades,
        precioBulto: precio.precioBulto,
        bonificacion: promoResult.bonificacion,
        cantBonificada: promoResult.cantBonificada,
        subtotalNeto,
        promocionesAplicadas: promoResult.promocionesAplicadas,
      })
    }

    const totalBruto = lineasCalculadas.reduce(
      (sum, l) => sum + l.cantBultos * l.precioBulto,
      0
    )
    const totalNeto = lineasCalculadas.reduce((sum, l) => sum + l.subtotalNeto, 0)

    const pedido: Pedido = {
      idPedido,
      timestamp: new Date().toISOString(),
      idCliente,
      nombreCliente,
      lineas: lineasCalculadas,
      totalBruto,
      totalNeto,
      observaciones,
    }

    await appendPedido(pedido)

    return Response.json({ ok: true, idPedido, totalNeto })
  } catch (err) {
    return Response.json(
      { error: (err as Error).message },
      { status: 500 }
    )
  }
}
