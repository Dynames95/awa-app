export interface Agrupacion {
  idFormaAgrupar: string
  desFormaAgrupar: string
  idArticulo: number
  idAgrupacion: string
  desAgrupacion: string
}

export interface Articulo {
  idArticulo: number
  desArticulo: string
  desCortaArticulo: string
  unidadesBulto: number
  minimoVenta: number
  visibleMobile: boolean
  codBarraBulto?: string
  codBarraUnidad?: string
  eAgrupaciones?: Agrupacion[]
}

export interface StockArticulo {
  idArticulo: number
  cantBultos: number
  cantUnidades: number
  fecVtoLote?: string
}

export interface PrecioArticulo {
  idArticulo: number
  idListaPrecio: number
  precioBulto: number
  precioUnidad: number
}

export interface Promocion {
  idPromocion: number
  idArticulo: number
  tipoPromo: 'BONIFICACION' | 'DESCUENTO_PCT' | 'NxM'
  descripcion: string
  cantidadMinima: number
  cantidadBonificada: number
  porcentajeDescuento: number
  vigenciaDesde: string
  vigenciaHasta?: string
  activo: boolean
}

export interface ArticuloCatalogo {
  articulo: Articulo
  stock: StockArticulo
  precio: PrecioArticulo
  promociones: Promocion[]
  precioEfectivo: number
  unidadesBonus: number
}

export interface LineaPedido {
  idArticulo: number
  desArticulo: string
  cantBultos: number
  cantUnidades: number
  precioBulto: number
  bonificacion: number
  cantBonificada: number
  subtotalNeto: number
  promocionesAplicadas: string
}

export interface Pedido {
  idPedido: string
  timestamp: string
  idCliente: number
  nombreCliente: string
  lineas: LineaPedido[]
  totalBruto: number
  totalNeto: number
  observaciones?: string
}

export interface Cliente {
  idCliente: number
  idListaPrecio: number
  desListaPrecio: string
  email: string
  anulado: boolean
}
