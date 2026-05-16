import type { PrecioArticulo, Promocion } from '@/types'

export const mockPrecios: PrecioArticulo[] = [
  { idArticulo: 62, idListaPrecio: 1, precioBulto: 1200, precioUnidad: 200 },
  { idArticulo: 63, idListaPrecio: 1, precioBulto: 2400, precioUnidad: 400 },
  { idArticulo: 64, idListaPrecio: 1, precioBulto: 1800, precioUnidad: 300 },
  { idArticulo: 65, idListaPrecio: 1, precioBulto: 3600, precioUnidad: 600 },
  { idArticulo: 66, idListaPrecio: 1, precioBulto: 4800, precioUnidad: 800 },
  { idArticulo: 67, idListaPrecio: 1, precioBulto: 1500, precioUnidad: 250 },
  { idArticulo: 68, idListaPrecio: 1, precioBulto: 2100, precioUnidad: 350 },
  { idArticulo: 69, idListaPrecio: 1, precioBulto: 3000, precioUnidad: 500 },
  { idArticulo: 70, idListaPrecio: 1, precioBulto: 4200, precioUnidad: 700 },
  { idArticulo: 71, idListaPrecio: 1, precioBulto: 5000, precioUnidad: 833 },
]

export const mockPromociones: Promocion[] = [
  {
    idPromocion: 1,
    idArticulo: 62,
    tipoPromo: 'BONIFICACION',
    descripcion: '5+1',
    cantidadMinima: 5,
    cantidadBonificada: 1,
    porcentajeDescuento: 0,
    vigenciaDesde: '2024-01-01',
    vigenciaHasta: undefined,
    activo: true,
  },
  {
    idPromocion: 2,
    idArticulo: 62,
    tipoPromo: 'DESCUENTO_PCT',
    descripcion: '10% descuento',
    cantidadMinima: 1,
    cantidadBonificada: 0,
    porcentajeDescuento: 10,
    vigenciaDesde: '2024-01-01',
    vigenciaHasta: undefined,
    activo: true,
  },
  {
    idPromocion: 3,
    idArticulo: 63,
    tipoPromo: 'NxM',
    descripcion: '2x1',
    cantidadMinima: 2,
    cantidadBonificada: 1,
    porcentajeDescuento: 0,
    vigenciaDesde: '2024-01-01',
    vigenciaHasta: undefined,
    activo: true,
  },
]
