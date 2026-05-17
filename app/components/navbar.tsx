'use client'

import Link from 'next/link'
import { useCart } from '@/app/providers/cart-provider'

export function Navbar() {
  const { state, totalItems } = useCart()

  return (
    <header className="sticky top-0 z-50 bg-awa-dark shadow-md">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link href="/catalog" className="flex items-center gap-2 shrink-0">
          <span className="text-white font-extrabold text-2xl tracking-widest">AWA</span>
        </Link>

        {/* Cliente */}
        {state.cliente && (
          <span className="text-white/70 text-sm font-medium truncate hidden sm:block text-center flex-1">
            {state.cliente.desListaPrecio}
          </span>
        )}

        {/* Mi Cuenta */}
        <Link
          href="/cuenta"
          className="flex items-center bg-white/10 hover:bg-white/20 transition-colors rounded-xl px-3 py-2 shrink-0"
          title="Mi Cuenta"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5 text-white">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0012 15.75a7.488 7.488 0 00-5.982 2.975m11.963 0a9 9 0 10-11.963 0m11.963 0A8.966 8.966 0 0112 21a8.966 8.966 0 01-5.982-2.275M15 9.75a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </Link>

        {/* Carrito */}
        <Link
          href="/cart"
          className="relative flex items-center gap-2 bg-white/10 hover:bg-white/20 transition-colors rounded-xl px-4 py-2 shrink-0"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5 text-white">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
          </svg>
          <span className="text-white text-sm font-semibold hidden sm:inline">Carrito</span>
          {totalItems > 0 && (
            <span className="absolute -top-2 -right-2 bg-sky-400 text-[#1B3A6B] text-xs font-extrabold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
              {totalItems > 99 ? '99+' : totalItems}
            </span>
          )}
        </Link>

      </div>
    </header>
  )
}
