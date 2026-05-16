'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useCart } from '@/app/providers/cart-provider'
import { Navbar } from '@/app/components/navbar'
import { aplicarPromociones, calcularSubtotalNeto } from '@/lib/promo-engine'

function formatPrecio(n: number) {
  return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
}

function generateId(): string {
  return `PED-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}

export default function ConfirmPage() {
  const router = useRouter()
  const { state, clearCart } = useCart()
  const { items, cliente } = state
  const [observaciones, setObservaciones] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pedidoId, setPedidoId] = useState<string | null>(null)

  useEffect(() => { window.scrollTo(0, 0) }, [])

  useEffect(() => {
    if (!cliente) router.push('/')
    else if (!items.length && !pedidoId) router.push('/cart')
  }, [cliente, items.length, pedidoId, router])

  if (!cliente || (!items.length && !pedidoId)) return null

  const lineas = items.map(({ catalogo, cantBultos }) => {
    const { articulo, precio, promociones } = catalogo
    const promo = aplicarPromociones(promociones, cantBultos, precio.precioBulto, articulo.unidadesBulto)
    const subtotal = calcularSubtotalNeto(cantBultos, precio.precioBulto, promo.bonificacion)
    return { catalogo, cantBultos, promo, subtotal }
  })

  const totalBruto = lineas.reduce((s, l) => s + l.cantBultos * l.catalogo.precio.precioBulto, 0)
  const totalNeto  = lineas.reduce((s, l) => s + l.subtotal, 0)

  async function handleConfirmar() {
    if (!cliente) return
    setLoading(true)
    setError(null)

    const idPedido = generateId()

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idPedido,
          idCliente: cliente.idCliente,
          nombreCliente: cliente.desListaPrecio,
          idListaPrecio: cliente.idListaPrecio,
          observaciones,
          lineas: items.map(({ catalogo, cantBultos }) => ({
            idArticulo: catalogo.articulo.idArticulo,
            desArticulo: catalogo.articulo.desArticulo,
            cantBultos,
            cantUnidades: cantBultos * catalogo.articulo.unidadesBulto,
            unidadesBulto: catalogo.articulo.unidadesBulto,
          })),
        }),
      })

      if (!res.ok) {
        const data = await res.json() as { error?: string }
        throw new Error(data.error ?? `Error ${res.status}`)
      }

      clearCart()
      setPedidoId(idPedido)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  // ── Success screen ────────────────────────────────────────────────────────
  if (pedidoId) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="text-center max-w-sm">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-100 mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-10 h-10 text-green-600">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            </div>
            <h2 className="text-2xl font-extrabold text-slate-800 mb-2">¡Pedido enviado!</h2>
            <p className="text-slate-500 text-sm mb-1">Tu pedido fue registrado correctamente.</p>
            <p className="text-xs text-slate-400 font-mono bg-slate-100 rounded-lg px-3 py-2 inline-block mb-8">
              {pedidoId}
            </p>
            <div className="flex flex-col gap-3">
              <Link
                href="/catalog"
                className="block bg-[#1B3A6B] hover:bg-blue-800 text-white font-semibold py-3 rounded-xl transition-all shadow-md hover:shadow-lg text-sm"
              >
                Hacer otro pedido
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Confirm screen ────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6 space-y-4">

        <Link href="/cart" className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Volver al carrito
        </Link>

        {/* Cliente */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">Cliente</p>
          <p className="font-bold text-slate-800">{cliente.desListaPrecio}</p>
          <p className="text-xs text-slate-400 mt-0.5">
            Cod. {cliente.idCliente} · Lista de precios {cliente.idListaPrecio}
          </p>
        </div>

        {/* Tabla de líneas */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-50">
            <h3 className="font-bold text-slate-800 text-sm">Detalle del pedido</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  <th className="text-left px-4 py-2.5">Artículo</th>
                  <th className="text-right px-4 py-2.5">Bultos</th>
                  <th className="text-right px-4 py-2.5 hidden sm:table-cell">Precio unit.</th>
                  <th className="text-right px-4 py-2.5 hidden sm:table-cell">Bono</th>
                  <th className="text-right px-4 py-2.5">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {lineas.map(({ catalogo, cantBultos, promo, subtotal }) => (
                  <tr key={catalogo.articulo.idArticulo} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800 leading-snug">{catalogo.articulo.desArticulo}</p>
                      {promo.promocionesAplicadas && (
                        <p className="text-xs text-green-600 font-medium mt-0.5">{promo.promocionesAplicadas}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-700">{cantBultos}</td>
                    <td className="px-4 py-3 text-right text-slate-500 hidden sm:table-cell">
                      {formatPrecio(catalogo.precio.precioBulto)}
                    </td>
                    <td className="px-4 py-3 text-right hidden sm:table-cell">
                      {promo.cantBonificada > 0
                        ? <span className="text-amber-600 font-semibold">+{promo.cantBonificada}</span>
                        : <span className="text-slate-300">—</span>
                      }
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#1B3A6B]">{formatPrecio(subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Totales */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 space-y-2.5 text-sm">
          <div className="flex justify-between text-slate-500">
            <span>Subtotal bruto</span>
            <span>{formatPrecio(totalBruto)}</span>
          </div>
          {totalNeto < totalBruto && (
            <div className="flex justify-between text-green-600 font-medium">
              <span>Ahorro total</span>
              <span>−{formatPrecio(totalBruto - totalNeto)}</span>
            </div>
          )}
          <div className="flex justify-between items-baseline border-t border-slate-100 pt-2.5">
            <span className="font-bold text-slate-800 text-base">Total a pagar</span>
            <span className="font-extrabold text-[#1B3A6B] text-2xl">{formatPrecio(totalNeto)}</span>
          </div>
        </div>

        {/* Observaciones */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4">
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Observaciones <span className="font-normal text-slate-400">(opcional)</span>
          </label>
          <textarea
            value={observaciones}
            onChange={e => setObservaciones(e.target.value)}
            rows={3}
            placeholder="Horario de entrega, instrucciones especiales..."
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-all"
          />
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 shrink-0 mt-0.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <div>
              <p className="font-semibold">Error al enviar el pedido</p>
              <p className="mt-0.5 text-red-600">{error}</p>
            </div>
          </div>
        )}

        {/* Submit */}
        <button
          onClick={handleConfirmar}
          disabled={loading}
          className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition-all duration-200 shadow-md hover:shadow-lg text-sm"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Enviando pedido...
            </span>
          ) : 'Enviar pedido'}
        </button>

      </main>
    </div>
  )
}
