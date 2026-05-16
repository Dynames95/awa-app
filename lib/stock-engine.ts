import type { StockArticulo } from '@/types'

export interface StockStatus {
  stock: StockArticulo
  disponible: boolean      // cantBultos > 0
  bajoMinimo: boolean      // cantBultos < minimoVenta
  mensaje: string | null
}

export function evaluarStock(stock: StockArticulo, minimoVenta: number): StockStatus {
  const disponible = stock.cantBultos > 0
  const bajoMinimo = stock.cantBultos < minimoVenta

  let mensaje: string | null = null
  if (!disponible) mensaje = 'Sin stock'
  else if (bajoMinimo) mensaje = `Stock bajo (${stock.cantBultos} bultos disponibles)`

  return { stock, disponible, bajoMinimo, mensaje }
}

export function indexarStock(stocks: StockArticulo[]): Map<number, StockArticulo> {
  return new Map(stocks.map(s => [s.idArticulo, s]))
}
