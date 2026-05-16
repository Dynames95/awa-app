'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useCart } from '@/app/providers/cart-provider'
import { useToast } from '@/app/components/toast'
import { Navbar } from '@/app/components/navbar'
import { aplicarPromociones, calcularSubtotalNeto } from '@/lib/promo-engine'
import type { Promocion } from '@/types'

function formatPrecio(n: number) {
  return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
}

interface PromoBadge { label: string; className: string }
function getPromoBadge(p: Promocion): PromoBadge {
  if (p.tipoPromo === 'BONIFICACION')
    return { label: p.descripcion, className: 'bg-amber-100 text-amber-800' }
  if (p.tipoPromo === 'DESCUENTO_PCT')
    return { label: p.descripcion, className: 'bg-blue-100 text-blue-700' }
  return { label: p.descripcion, className: 'bg-orange-100 text-orange-700' }
}

export default function CartPage() {
  const router = useRouter()
  const { state, updateQty, removeItem } = useCart()
  const toast = useToast()
  const { items, cliente } = state

  useEffect(() => {
    if (!cliente) router.push('/')
  }, [cliente, router])

  useEffect(() => { window.scrollTo(0, 0) }, [])

  if (!cliente) return null

  const lineas = items.map(({ catalogo, cantBultos }) => {
    const { articulo, precio, promociones } = catalogo
    const promo = aplicarPromociones(promociones, cantBultos, precio.precioBulto, articulo.unidadesBulto)
    const subtotal = calcularSubtotalNeto(cantBultos, precio.precioBulto, promo.bonificacion)
    return { catalogo, cantBultos, promo, subtotal }
  })

  const totalBruto = lineas.reduce((s, l) => s + l.cantBultos * l.catalogo.precio.precioBulto, 0)
  const totalNeto  = lineas.reduce((s, l) => s + l.subtotal, 0)
  const totalAhorro = totalBruto - totalNeto
  const totalBonificados = lineas.reduce((s, l) => s + l.promo.cantBonificada, 0)

  function handleRemove(idArticulo: number, nombre: string) {
    removeItem(idArticulo)
    toast(`${nombre} eliminado`, 'info')
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">

        {/* Back link */}
        <Link href="/catalog" className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-800 font-medium mb-6 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Seguir comprando
        </Link>

        {items.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
            <div className="w-20 h-20 rounded-2xl bg-slate-100 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.2} stroke="currentColor" className="w-10 h-10 text-slate-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
              </svg>
            </div>
            <div>
              <p className="text-slate-700 font-semibold text-lg">El carrito está vacío</p>
              <p className="text-slate-400 text-sm mt-1">Agregá productos desde el catálogo</p>
            </div>
            <Link href="/catalog" className="mt-2 bg-[#1B3A6B] hover:bg-blue-800 text-white text-sm font-semibold px-6 py-2.5 rounded-xl transition-all shadow-sm">
              Ver catálogo
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">

            {/* Items list */}
            <div className="space-y-3">
              <h2 className="font-bold text-slate-800 text-lg mb-1">
                Carrito <span className="text-slate-400 font-normal text-base">({items.length} artículo{items.length !== 1 ? 's' : ''})</span>
              </h2>

              {lineas.map(({ catalogo, cantBultos, promo, subtotal }) => {
                const { articulo, precio, promociones } = catalogo
                return (
                  <div key={articulo.idArticulo} className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-800 text-sm leading-snug">
                          {articulo.desArticulo}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {formatPrecio(precio.precioBulto)} / bulto
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemove(articulo.idArticulo, articulo.desArticulo)}
                        className="text-slate-300 hover:text-red-500 transition-colors shrink-0"
                        aria-label="Quitar"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>

                    {/* Promo badges */}
                    {promo.promocionesAplicadas && (
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {promociones.map(p => {
                          const badge = getPromoBadge(p)
                          return (
                            <span key={p.idPromocion} className={`text-xs font-semibold px-2 py-0.5 rounded-full ${badge.className}`}>
                              {badge.label}
                            </span>
                          )
                        })}
                        {promo.cantBonificada > 0 && (
                          <span className="text-xs font-semibold text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                            +{promo.cantBonificada} sin cargo
                          </span>
                        )}
                      </div>
                    )}

                    {/* Qty + subtotal */}
                    <div className="flex items-center gap-3">
                      <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                        <button
                          onClick={() => updateQty(articulo.idArticulo, cantBultos - 1)}
                          className="px-3 py-2 text-slate-600 hover:bg-slate-50 transition-colors font-bold text-sm"
                        >−</button>
                        <input
                          type="number"
                          value={cantBultos}
                          min={Math.max(articulo.minimoVenta || 1, 1)}
                          onChange={e => updateQty(articulo.idArticulo, Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-12 text-center text-sm font-semibold py-2 border-x border-slate-200 focus:outline-none text-slate-800"
                        />
                        <button
                          onClick={() => updateQty(articulo.idArticulo, cantBultos + 1)}
                          className="px-3 py-2 text-slate-600 hover:bg-slate-50 transition-colors font-bold text-sm"
                        >+</button>
                      </div>

                      <div className="ml-auto text-right">
                        {promo.bonificacion > 0 && (
                          <p className="text-xs text-slate-400 line-through">
                            {formatPrecio(cantBultos * precio.precioBulto)}
                          </p>
                        )}
                        <p className="font-extrabold text-[#1B3A6B] text-base">{formatPrecio(subtotal)}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Summary panel */}
            <div>
              <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 lg:sticky lg:top-20">
                <h3 className="font-bold text-slate-800 text-base mb-4">Resumen del pedido</h3>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-slate-500">
                    <span>Subtotal bruto</span>
                    <span>{formatPrecio(totalBruto)}</span>
                  </div>

                  {totalAhorro > 0 && (
                    <div className="flex justify-between text-green-600 font-medium">
                      <span>Descuentos</span>
                      <span>−{formatPrecio(totalAhorro)}</span>
                    </div>
                  )}

                  {totalBonificados > 0 && (
                    <div className="flex justify-between text-amber-600 font-medium">
                      <span>Bultos bonificados</span>
                      <span>+{totalBonificados}</span>
                    </div>
                  )}

                  <div className="border-t border-slate-100 pt-3 flex justify-between items-baseline">
                    <span className="font-bold text-slate-800 text-base">Total a pagar</span>
                    <span className="font-extrabold text-[#1B3A6B] text-2xl">{formatPrecio(totalNeto)}</span>
                  </div>
                </div>

                <Link
                  href="/confirm"
                  className="mt-5 block w-full bg-[#1B3A6B] hover:bg-blue-800 text-white text-sm font-bold py-3 rounded-xl text-center transition-all duration-200 shadow-md hover:shadow-lg"
                >
                  Confirmar pedido →
                </Link>

                <Link
                  href="/catalog"
                  className="mt-2 block w-full text-slate-500 hover:text-slate-700 text-sm font-medium py-2.5 rounded-xl text-center transition-colors border border-slate-200 hover:border-slate-300"
                >
                  Seguir comprando
                </Link>
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  )
}
