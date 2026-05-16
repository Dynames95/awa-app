import type { Promocion } from '@/types'

export interface PromoResultado {
  bonificacion: number       // porcentaje total de descuento (0–100) para LineaPedido
  cantBonificada: number     // unidades/bultos sin cargo
  precioEfectivo: number     // precioBulto después de DESCUENTO_PCT
  unidadesBonus: number      // alias semántico de cantBonificada
  promocionesAplicadas: string
}

export function aplicarPromociones(
  promociones: Promocion[],
  cantidadBultos: number,
  precioBulto: number,
  unidadesBulto: number,
): PromoResultado {
  let bonificacion = 0
  let cantBonificada = 0
  const nombresAplicados: string[] = []

  for (const promo of promociones) {
    if (promo.tipoPromo === 'BONIFICACION') {
      if (cantidadBultos >= promo.cantidadMinima) {
        cantBonificada += Math.floor(cantidadBultos / promo.cantidadMinima) * promo.cantidadBonificada
        nombresAplicados.push(promo.descripcion)
      }
    } else if (promo.tipoPromo === 'DESCUENTO_PCT') {
      if (cantidadBultos >= promo.cantidadMinima) {
        bonificacion += promo.porcentajeDescuento
        nombresAplicados.push(promo.descripcion)
      }
    } else if (promo.tipoPromo === 'NxM') {
      // A nivel de unidades sueltas
      const totalUnidades = cantidadBultos * unidadesBulto
      if (totalUnidades >= promo.cantidadMinima) {
        const bonusUnidades = Math.floor(totalUnidades / promo.cantidadMinima) * promo.cantidadBonificada
        // Convertir unidades bonus → bultos (enteros)
        cantBonificada += Math.floor(bonusUnidades / unidadesBulto)
        nombresAplicados.push(promo.descripcion)
      }
    }
  }

  bonificacion = Math.min(bonificacion, 100)
  const precioEfectivo = precioBulto * (1 - bonificacion / 100)

  return {
    bonificacion,
    cantBonificada,
    precioEfectivo,
    unidadesBonus: cantBonificada,
    promocionesAplicadas: nombresAplicados.join(', '),
  }
}

export function calcularSubtotalNeto(
  cantidadBultos: number,
  precioBulto: number,
  bonificacion: number
): number {
  return cantidadBultos * precioBulto * (1 - bonificacion / 100)
}
