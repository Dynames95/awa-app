'use client'

import { createContext, useContext, useEffect, useReducer } from 'react'
import type { ArticuloCatalogo, Cliente } from '@/types'

export interface CartItem {
  catalogo: ArticuloCatalogo
  cantBultos: number
}

interface CartState {
  items: CartItem[]
  cliente: Cliente | null
}

type CartAction =
  | { type: 'SET_CLIENTE'; cliente: Cliente }
  | { type: 'ADD_ITEM'; catalogo: ArticuloCatalogo; cantBultos: number }
  | { type: 'UPDATE_QTY'; idArticulo: number; cantBultos: number }
  | { type: 'REMOVE_ITEM'; idArticulo: number }
  | { type: 'CLEAR' }
  | { type: 'HYDRATE'; state: CartState }

function reducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'SET_CLIENTE':
      return { ...state, cliente: action.cliente }

    case 'ADD_ITEM': {
      const exists = state.items.find(i => i.catalogo.articulo.idArticulo === action.catalogo.articulo.idArticulo)
      if (exists) {
        return {
          ...state,
          items: state.items.map(i =>
            i.catalogo.articulo.idArticulo === action.catalogo.articulo.idArticulo
              ? { ...i, cantBultos: i.cantBultos + action.cantBultos }
              : i
          ),
        }
      }
      return { ...state, items: [...state.items, { catalogo: action.catalogo, cantBultos: action.cantBultos }] }
    }

    case 'UPDATE_QTY':
      if (action.cantBultos <= 0) {
        return { ...state, items: state.items.filter(i => i.catalogo.articulo.idArticulo !== action.idArticulo) }
      }
      return {
        ...state,
        items: state.items.map(i =>
          i.catalogo.articulo.idArticulo === action.idArticulo
            ? { ...i, cantBultos: action.cantBultos }
            : i
        ),
      }

    case 'REMOVE_ITEM':
      return { ...state, items: state.items.filter(i => i.catalogo.articulo.idArticulo !== action.idArticulo) }

    case 'CLEAR':
      return { items: [], cliente: state.cliente }

    case 'HYDRATE':
      return action.state

    default:
      return state
  }
}

const STORAGE_KEY = 'awa_cart'

interface CartContextValue {
  state: CartState
  setCliente: (cliente: Cliente) => void
  addItem: (catalogo: ArticuloCatalogo, cantBultos: number) => void
  updateQty: (idArticulo: number, cantBultos: number) => void
  removeItem: (idArticulo: number) => void
  clearCart: () => void
  totalItems: number
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { items: [], cliente: null })

  // Hidratar desde localStorage al montar
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) dispatch({ type: 'HYDRATE', state: JSON.parse(raw) as CartState })
    } catch {
      // localStorage no disponible o JSON inválido
    }
  }, [])

  // Persistir en localStorage en cada cambio
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Silencioso
    }
  }, [state])

  const value: CartContextValue = {
    state,
    setCliente: (cliente) => dispatch({ type: 'SET_CLIENTE', cliente }),
    addItem: (catalogo, cantBultos) => dispatch({ type: 'ADD_ITEM', catalogo, cantBultos }),
    updateQty: (idArticulo, cantBultos) => dispatch({ type: 'UPDATE_QTY', idArticulo, cantBultos }),
    removeItem: (idArticulo) => dispatch({ type: 'REMOVE_ITEM', idArticulo }),
    clearCart: () => dispatch({ type: 'CLEAR' }),
    totalItems: state.items.reduce((sum, i) => sum + i.cantBultos, 0),
  }

  return <CartContext value={value}>{children}</CartContext>
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart debe usarse dentro de CartProvider')
  return ctx
}
