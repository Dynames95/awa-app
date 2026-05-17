'use client'

import { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from '@/app/providers/cart-provider'
import { useToast } from '@/app/components/toast'
import { Navbar } from '@/app/components/navbar'
import { SkeletonGrid } from '@/app/components/skeleton'
import { aplicarPromociones } from '@/lib/promo-engine'
import type { ArticuloCatalogo, Promocion } from '@/types'

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatPrecio(n: number) {
  return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
}

function nombre(a: ArticuloCatalogo['articulo']) {
  return a.desCortaArticulo?.trim() || a.desArticulo
}

interface PromoBadge { label: string; className: string }

function getPromoBadge(p: Promocion): PromoBadge {
  if (p.tipoPromo === 'BONIFICACION')
    return { label: p.descripcion, className: 'bg-amber-100 text-amber-800 border border-amber-200' }
  if (p.tipoPromo === 'DESCUENTO_PCT')
    return { label: p.descripcion, className: 'bg-blue-100 text-blue-700 border border-blue-200' }
  return { label: p.descripcion, className: 'bg-orange-100 text-orange-700 border border-orange-200' }
}

// ─── ProductCard ─────────────────────────────────────────────────────────────

function ProductCard({
  item,
  onAdd,
}: {
  item: ArticuloCatalogo
  onAdd: (item: ArticuloCatalogo, qty: number) => void
}) {
  const { articulo, stock, precio, promociones } = item
  const sinStock = stock.cantBultos === 0
  const minQty = Math.max(articulo.minimoVenta || 1, 1)
  const [qty, setQty] = useState(minQty)

  const promo = aplicarPromociones(promociones, qty, precio.precioBulto, articulo.unidadesBulto)

  function decr() { setQty(q => Math.max(minQty, q - 1)) }
  function incr() { setQty(q => q + 1) }
  function handleInput(v: string) {
    const n = parseInt(v, 10)
    if (!isNaN(n)) setQty(Math.max(minQty, n))
  }

  return (
    <div className={`rounded-xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden ${sinStock ? 'opacity-40' : ''}`}>

      {/* Header */}
      <div className="p-4 flex-1 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-bold text-slate-800 text-sm leading-snug line-clamp-2">
              {articulo.desArticulo}
            </p>
            {articulo.desCortaArticulo?.trim() && articulo.desCortaArticulo !== articulo.desArticulo && (
              <p className="text-xs text-slate-400 mt-0.5 truncate">{articulo.desCortaArticulo}</p>
            )}
          </div>
          <span className={`shrink-0 text-xs font-semibold px-2 py-1 rounded-full ${sinStock ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {sinStock ? 'Sin stock' : `${stock.cantBultos} bultos`}
          </span>
        </div>

        {/* Precio */}
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-2xl font-extrabold text-[#1B3A6B]">
            {formatPrecio(promo.precioEfectivo)}
          </span>
          {promo.bonificacion > 0 && (
            <>
              <span className="text-sm text-slate-400 line-through">{formatPrecio(precio.precioBulto)}</span>
              <span className="text-xs font-bold text-green-600">−{promo.bonificacion}%</span>
            </>
          )}
          <span className="text-xs text-slate-400 ml-auto">/ bulto</span>
        </div>

        {/* Bonus units */}
        {promo.cantBonificada > 0 && (
          <p className="text-xs text-green-700 font-semibold bg-green-50 rounded-lg px-2.5 py-1.5">
            +{promo.cantBonificada} bulto{promo.cantBonificada !== 1 ? 's' : ''} sin cargo
          </p>
        )}

        {/* Promo badges */}
        {promociones.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {promociones.map(p => {
              const badge = getPromoBadge(p)
              return (
                <span key={p.idPromocion} className={`text-xs font-semibold px-2 py-0.5 rounded-full ${badge.className}`}>
                  {badge.label}
                </span>
              )
            })}
          </div>
        )}
      </div>

      {/* Footer — quantity + add */}
      <div className="px-4 pb-4">
        {sinStock ? (
          <div className="text-center text-xs text-slate-400 font-medium py-2 border border-slate-100 rounded-lg bg-slate-50">
            Agotado — sin stock disponible
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {/* Quantity selector */}
            <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
              <button onClick={decr} className="px-3 py-2 text-slate-600 hover:bg-slate-50 transition-colors font-bold text-sm">−</button>
              <input
                type="number"
                value={qty}
                min={minQty}
                onChange={e => handleInput(e.target.value)}
                className="w-12 text-center text-sm font-semibold py-2 border-x border-slate-200 focus:outline-none text-slate-800"
              />
              <button onClick={incr} className="px-3 py-2 text-slate-600 hover:bg-slate-50 transition-colors font-bold text-sm">+</button>
            </div>
            {/* Add button */}
            <button
              onClick={() => onAdd(item, qty)}
              className="flex-1 bg-[#1B3A6B] hover:bg-blue-800 text-white text-sm font-semibold py-2 rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
            >
              Agregar
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

interface Opciones {
  categorias: string[]
  marcas: string[]
}

export default function CatalogPage() {
  const router = useRouter()
  const { state, addItem } = useCart()
  const toast = useToast()
  const [catalogo, setCatalogo] = useState<ArticuloCatalogo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState(() => {
    if (typeof window === 'undefined') return ''
    return new URLSearchParams(window.location.search).get('busqueda') ?? ''
  })
  const [categoriaActiva, setCategoriaActiva] = useState('')
  const [marcaActiva, setMarcaActiva] = useState('')
  const [opciones, setOpciones] = useState<Opciones>({ categorias: [], marcas: [] })

  useEffect(() => { window.scrollTo(0, 0) }, [])

  // Actualiza la lista de marcas cada vez que cambia la categoría activa
  useEffect(() => {
    let cancelled = false
    const url = categoriaActiva
      ? `/api/chess/categorias?categoria=${encodeURIComponent(categoriaActiva)}`
      : '/api/chess/categorias'
    fetch(url)
      .then(r => r.json() as Promise<Partial<Opciones>>)
      .then(data => { if (!cancelled && data.marcas) setOpciones(prev => ({ ...prev, marcas: data.marcas! })) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [categoriaActiva])

  // Actualiza la lista de categorías cada vez que cambia la marca activa
  useEffect(() => {
    let cancelled = false
    const url = marcaActiva
      ? `/api/chess/categorias?marca=${encodeURIComponent(marcaActiva)}`
      : '/api/chess/categorias'
    fetch(url)
      .then(r => r.json() as Promise<Partial<Opciones>>)
      .then(data => { if (!cancelled && data.categorias) setOpciones(prev => ({ ...prev, categorias: data.categorias! })) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [marcaActiva])

  useEffect(() => {
    if (!state.cliente) { router.push('/'); return }
    setLoading(true)
    setError(null)

    const params = new URLSearchParams({ idListaPrecio: String(state.cliente.idListaPrecio) })
    if (categoriaActiva) params.set('categoria', categoriaActiva)
    if (marcaActiva) params.set('marca', marcaActiva)

    fetch(`/api/catalog?${params}`)
      .then(res => {
        if (!res.ok) throw new Error('Error al cargar el catálogo')
        return res.json() as Promise<ArticuloCatalogo[]>
      })
      .then(setCatalogo)
      .catch(err => setError((err as Error).message))
      .finally(() => setLoading(false))
  }, [state.cliente, router, categoriaActiva, marcaActiva])

  const filtrado = useMemo(() => {
    if (!busqueda) return catalogo
    const q = busqueda.toLowerCase()
    return catalogo.filter(item =>
      item.articulo.desArticulo.toLowerCase().includes(q) ||
      (item.articulo.desCortaArticulo ?? '').toLowerCase().includes(q)
    )
  }, [catalogo, busqueda])

  function handleAdd(item: ArticuloCatalogo, qty: number) {
    addItem(item, qty)
    toast(`${nombre(item.articulo)} agregado al carrito`, 'success')
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      {/* Search + filters */}
      <div className="bg-white border-b border-slate-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 space-y-2">
          {/* Search */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
            </div>
            <input
              type="search"
              placeholder="Buscar artículos..."
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-slate-50"
            />
          </div>

          {/* Dropdowns */}
          <div className="flex gap-2">
            <select
              value={categoriaActiva}
              onChange={e => setCategoriaActiva(e.target.value)}
              className="flex-1 text-sm border border-slate-200 rounded-xl py-2 px-3 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-700"
            >
              <option value="">Todas las categorías</option>
              {opciones.categorias.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={marcaActiva}
              onChange={e => setMarcaActiva(e.target.value)}
              className="flex-1 text-sm border border-slate-200 rounded-xl py-2 px-3 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-slate-700"
            >
              <option value="">Todas las marcas</option>
              {opciones.marcas.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        {loading && <SkeletonGrid />}

        {error && (
          <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 shrink-0">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            {error}
          </div>
        )}

        {!loading && !error && (
          <>
            <p className="text-xs text-slate-400 font-medium mb-4">
              {filtrado.length} artículo{filtrado.length !== 1 ? 's' : ''}
              {categoriaActiva && ` · ${categoriaActiva}`}
              {marcaActiva && ` · ${marcaActiva}`}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtrado.map(item => (
                <ProductCard
                  key={item.articulo.idArticulo}
                  item={item}
                  onAdd={handleAdd}
                />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
