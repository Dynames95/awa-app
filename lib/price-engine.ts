import type { PrecioArticulo } from '@/types'

export function getPrecio(
  precios: PrecioArticulo[],
  idArticulo: number,
  idListaPrecio: number
): PrecioArticulo | null {
  return (
    precios.find(p => p.idArticulo === idArticulo && p.idListaPrecio === idListaPrecio) ?? null
  )
}
