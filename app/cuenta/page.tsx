'use client'

import { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useCart } from '@/app/providers/cart-provider'
import { Navbar } from '@/app/components/navbar'
import type { StockArticulo } from '@/types'

// ─── Tipos locales ─────────────────────────────────────────────────────────────

interface CliAlias {
  razonSocial: string
  identificador: string
  desTipoIdentificador: string
}

interface CliFuerza {
  idFuerzaVentas: number
  desFuerzaVenta: string
  fechaFinFuerza: string
  diasVisita: string
  periodicidadVisita: number
  idRuta: number
}

interface ClienteDetalle {
  idCliente: number
  desListaPrecio: string
  desFormaPago: string
  plazoPago: number
  email: string
  telefonoFijo: string
  telefonoMovil: string
  calle: string
  altura: number
  desLocalidad: string
  desProvincia: string
  cpbtesImpagos: number
  diasDeudaVencida: number
  eClialias: CliAlias[]
  eClifuerza: CliFuerza[]
}

interface PersonalComercial {
  idPersonal: number
  desPersonal: string
  idFuerzaVentas: number
  desFuerzaVentas: string
  cargo: string
  telefono: string
}

interface VentaAgrupada {
  key: string
  idDocumento: string
  dsDocumento: string
  letra: string
  serie: number
  nrodoc: number
  fecha: string
  anulado: boolean
  articulos: { dsArticulo: string; cantidad: number; precioUnitarioNeto: number }[]
  subtotalFinal: number
}

interface DashboardLinea {
  idArticulo: number
  dsArticulo: string
  cantidadSolicitada: number
  subtotalFinal: number
  fechaComprobate: string
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatPrecio(n: number) {
  return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
}

function formatFecha(iso: string) {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

const DIAS_SEMANA: Record<string, string> = {
  '1': 'Lun', '2': 'Mar', '3': 'Mié', '4': 'Jue', '5': 'Vie', '6': 'Sáb', '7': 'Dom',
}

function formatDiasVisita(dias: string) {
  if (!dias) return '—'
  return dias.split(',').map(d => DIAS_SEMANA[d.trim()] ?? d).join(', ')
}

function formatPeriodicidad(p: number) {
  if (p === 1) return 'Semanal'
  if (p === 2) return 'Quincenal'
  if (p === 3) return 'Mensual'
  return p > 0 ? `Cada ${p} semanas` : '—'
}

function nroComprobante(v: VentaAgrupada) {
  return `${v.letra} ${String(v.serie).padStart(4, '0')}-${String(v.nrodoc).padStart(8, '0')}`
}

function mesLabel(iso: string) {
  const [y, m] = iso.split('-')
  const nombres = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
  return `${nombres[parseInt(m, 10) - 1]} ${y.slice(2)}`
}

// ─── UI pequeños ───────────────────────────────────────────────────────────────

function SkeletonSection() {
  return (
    <div className="space-y-4 animate-pulse">
      {[80, 60, 70, 50].map((w, i) => (
        <div key={i} className="space-y-1">
          <div className="h-3 bg-slate-200 rounded w-16" />
          <div className="h-4 bg-slate-200 rounded" style={{ width: `${w}%` }} />
        </div>
      ))}
    </div>
  )
}

function SectionError() {
  return <p className="text-sm text-slate-400 italic">Información no disponible</p>
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
      <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">{title}</h2>
      {children}
    </div>
  )
}

function Field({ label, value }: { label: string; value?: string | number | null }) {
  if (value === undefined || value === null || value === '') return null
  return (
    <div>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="text-sm font-medium text-slate-800 mt-0.5">{value}</dd>
    </div>
  )
}

function Badge({ value, suffix, warn }: { value: number; suffix?: string; warn: boolean }) {
  const cls = warn
    ? 'bg-red-100 text-red-700 border border-red-200'
    : 'bg-green-100 text-green-700 border border-green-200'
  return (
    <span className={`inline-flex items-center gap-1 text-sm font-semibold px-2.5 py-1 rounded-full ${cls}`}>
      {value}{suffix}
    </span>
  )
}

// ─── SVG Bar Chart ─────────────────────────────────────────────────────────────

interface BarDatum { label: string; value: number; current: boolean }

function BarChart({ data }: { data: BarDatum[] }) {
  const [tooltip, setTooltip] = useState<{ idx: number; x: number; y: number } | null>(null)
  const max = Math.max(...data.map(d => d.value), 1)
  const W = 480
  const H = 160
  const PAD = { top: 12, right: 8, bottom: 32, left: 8 }
  const chartW = W - PAD.left - PAD.right
  const chartH = H - PAD.top - PAD.bottom
  const barW = Math.floor(chartW / data.length) - 4

  return (
    <div className="relative overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        style={{ minWidth: `${data.length * 52}px` }}
        onMouseLeave={() => setTooltip(null)}
      >
        {data.map((d, i) => {
          const barH = Math.max(2, (d.value / max) * chartH)
          const x = PAD.left + i * (chartW / data.length) + (chartW / data.length - barW) / 2
          const y = PAD.top + chartH - barH
          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={3}
                fill={d.current ? '#2563EB' : '#93C5FD'}
                onMouseEnter={e => {
                  const svg = (e.target as SVGElement).closest('svg')!.getBoundingClientRect()
                  const rect = (e.target as SVGElement).getBoundingClientRect()
                  setTooltip({
                    idx: i,
                    x: rect.left - svg.left + barW / 2,
                    y: rect.top - svg.top - 8,
                  })
                }}
                className="cursor-pointer"
              />
              <text
                x={x + barW / 2}
                y={H - 8}
                textAnchor="middle"
                fontSize={9}
                fill="#94A3B8"
              >
                {d.label}
              </text>
            </g>
          )
        })}
        {tooltip !== null && (
          <g>
            <rect
              x={Math.min(tooltip.x - 44, W - 96)}
              y={Math.max(tooltip.y - 24, 0)}
              width={88}
              height={20}
              rx={4}
              fill="#1E293B"
              opacity={0.9}
            />
            <text
              x={Math.min(tooltip.x, W - 52) + 0}
              y={Math.max(tooltip.y - 24, 0) + 13}
              textAnchor="middle"
              fontSize={9}
              fill="white"
            >
              {formatPrecio(data[tooltip.idx].value)}
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function CuentaPage() {
  const router = useRouter()
  const { state } = useCart()

  const [cliente, setCliente] = useState<ClienteDetalle | null>(null)
  const [loadingCliente, setLoadingCliente] = useState(true)
  const [errorCliente, setErrorCliente] = useState(false)

  const [vendedor, setVendedor] = useState<PersonalComercial | null>(null)
  const [loadingVendedor, setLoadingVendedor] = useState(true)
  const [errorVendedor, setErrorVendedor] = useState(false)

  const [ventas, setVentas] = useState<VentaAgrupada[]>([])
  const [loadingVentas, setLoadingVentas] = useState(true)
  const [errorVentas, setErrorVentas] = useState(false)

  const [dashboardLineas, setDashboardLineas] = useState<DashboardLinea[]>([])
  const [loadingDashboard, setLoadingDashboard] = useState(true)

  const [stockMap, setStockMap] = useState<Map<number, number>>(new Map())

  useEffect(() => { window.scrollTo(0, 0) }, [])

  // Sección 1 y 2: datos del cliente
  useEffect(() => {
    if (!state.cliente) { router.push('/'); return }
    fetch(`/api/chess/clientes?cliente=${state.cliente.idCliente}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then((data: ClienteDetalle[]) => setCliente(Array.isArray(data) ? data[0] : data))
      .catch(() => setErrorCliente(true))
      .finally(() => setLoadingCliente(false))
  }, [state.cliente, router])

  // Sección 3: vendedor — depende del cliente
  useEffect(() => {
    if (!cliente) return
    const fuerzaActual = [...cliente.eClifuerza]
      .reverse()
      .find(f => f.fechaFinFuerza === '9999-12-31')
    if (!fuerzaActual) { setLoadingVendedor(false); return }

    fetch(`/api/chess/personalComercial?idFuerzaVentas=${fuerzaActual.idFuerzaVentas}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then((personas: PersonalComercial[]) => {
        const found = personas.find(p => p.cargo === 'VENDEDOR') ?? personas[0] ?? null
        setVendedor(found)
      })
      .catch(() => setErrorVendedor(true))
      .finally(() => setLoadingVendedor(false))
  }, [cliente])

  // Sección 4: últimas compras
  useEffect(() => {
    if (!state.cliente) return
    fetch(`/api/chess/ventas?idCliente=${state.cliente.idCliente}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then(setVentas)
      .catch(() => setErrorVentas(true))
      .finally(() => setLoadingVentas(false))
  }, [state.cliente])

  // Secciones 5, 6, 7: dashboard (6 meses) + stock en paralelo
  useEffect(() => {
    if (!state.cliente) return

    const fetchDashboard = fetch(`/api/chess/ventas?idCliente=${state.cliente.idCliente}&modo=dashboard`)
      .then(r => { if (!r.ok) throw new Error(); return r.json() as Promise<DashboardLinea[]> })
      .then(setDashboardLineas)
      .catch(() => {})

    const fetchStock = fetch('/api/chess/stock')
      .then(r => r.ok ? r.json() as Promise<StockArticulo[]> : [])
      .then(items => {
        const m = new Map<number, number>()
        for (const s of items) m.set(s.idArticulo, s.cantBultos)
        setStockMap(m)
      })
      .catch(() => {})

    Promise.all([fetchDashboard, fetchStock]).finally(() => setLoadingDashboard(false))
  }, [state.cliente])

  const alias = cliente?.eClialias?.[0]
  const fuerzaActual = cliente
    ? [...cliente.eClifuerza].reverse().find(f => f.fechaFinFuerza === '9999-12-31')
    : null

  // Top 5 productos por cantidad total
  const topProductos = useMemo(() => {
    const mapa = new Map<number, { dsArticulo: string; totalCantidad: number }>()
    for (const l of dashboardLineas) {
      if (l.cantidadSolicitada <= 0) continue
      const prev = mapa.get(l.idArticulo)
      if (prev) {
        prev.totalCantidad += l.cantidadSolicitada
      } else {
        mapa.set(l.idArticulo, { dsArticulo: l.dsArticulo, totalCantidad: l.cantidadSolicitada })
      }
    }
    return [...mapa.entries()]
      .sort((a, b) => b[1].totalCantidad - a[1].totalCantidad)
      .slice(0, 5)
      .map(([idArticulo, v]) => ({ idArticulo, ...v }))
  }, [dashboardLineas])

  // Evolución mensual: suma de subtotalFinal por mes YYYY-MM
  const evolucionMensual = useMemo(() => {
    const hoy = new Date()
    const mesActual = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`

    const mapa = new Map<string, number>()
    for (const l of dashboardLineas) {
      const mes = l.fechaComprobate.slice(0, 7)
      mapa.set(mes, (mapa.get(mes) ?? 0) + l.subtotalFinal)
    }

    // Generar los últimos 6 meses ordenados cronológicamente
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(hoy.getFullYear(), hoy.getMonth() - (5 - i), 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      return {
        label: mesLabel(key + '-01'),
        value: mapa.get(key) ?? 0,
        current: key === mesActual,
      }
    })
  }, [dashboardLineas])

  // Alertas de stock para top 10 productos frecuentes
  const alertasStock = useMemo(() => {
    const top10 = [...topProductos.slice(0, 10)]
    return top10
      .map(p => ({ ...p, cantBultos: stockMap.get(p.idArticulo) ?? null }))
      .filter(p => p.cantBultos !== null && p.cantBultos < 10)
  }, [topProductos, stockMap])

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      {/* Sub-header */}
      <div className="bg-white border-b border-slate-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-12 flex items-center gap-4">
          <Link
            href="/catalog"
            className="flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-[#1B3A6B] transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
            Volver al catálogo
          </Link>
          <span className="text-slate-300">|</span>
          <h1 className="text-sm font-bold text-slate-700">Mi Cuenta</h1>
        </div>
      </div>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6 space-y-4">

        {/* Sección 7 — Alertas de Stock (banner condicional) */}
        {!loadingDashboard && alertasStock.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 text-amber-600 shrink-0">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
              <h2 className="text-sm font-bold text-amber-800">Alertas de Stock — Tus productos frecuentes</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {alertasStock.map(a => (
                <div key={a.idArticulo} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border ${a.cantBultos === 0 ? 'bg-red-100 border-red-200 text-red-700' : 'bg-amber-100 border-amber-200 text-amber-800'}`}>
                  <span className="truncate max-w-[180px]">{a.dsArticulo}</span>
                  <span>{a.cantBultos === 0 ? 'Sin stock' : `${a.cantBultos} bultos`}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Fila superior: 3 secciones */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* Sección 1 — Mi Información */}
          <SectionCard title="Mi Información">
            {loadingCliente && <SkeletonSection />}
            {errorCliente && <SectionError />}
            {!loadingCliente && !errorCliente && cliente && (
              <dl className="space-y-3">
                <Field label="Razón social" value={alias?.razonSocial} />
                <Field
                  label={alias?.desTipoIdentificador ?? 'Identificador'}
                  value={alias?.identificador}
                />
                <Field
                  label="Dirección"
                  value={[cliente.calle, cliente.altura, cliente.desLocalidad, cliente.desProvincia]
                    .filter(Boolean).join(', ')}
                />
                <Field label="Teléfono fijo" value={cliente.telefonoFijo || null} />
                <Field label="Teléfono móvil" value={cliente.telefonoMovil || null} />
                <Field label="Email" value={cliente.email || null} />
                <Field
                  label="Forma de pago"
                  value={cliente.desFormaPago
                    + (cliente.plazoPago > 0 ? ` — ${cliente.plazoPago} días` : '')}
                />
                <Field label="Lista de precios" value={cliente.desListaPrecio || null} />
              </dl>
            )}
          </SectionCard>

          {/* Sección 2 — Mi Situación Comercial */}
          <SectionCard title="Mi Situación Comercial">
            {loadingCliente && <SkeletonSection />}
            {errorCliente && <SectionError />}
            {!loadingCliente && !errorCliente && cliente && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-xs text-slate-400">Comprobantes impagos</p>
                  <Badge
                    value={cliente.cpbtesImpagos}
                    warn={cliente.cpbtesImpagos > 0}
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-slate-400">Días de deuda vencida</p>
                  <Badge
                    value={cliente.diasDeudaVencida}
                    suffix=" días"
                    warn={cliente.diasDeudaVencida > 0}
                  />
                </div>
              </div>
            )}
          </SectionCard>

          {/* Sección 3 — Mi Vendedor */}
          <SectionCard title="Mi Vendedor">
            {loadingVendedor && <SkeletonSection />}
            {errorVendedor && <SectionError />}
            {!loadingVendedor && !errorVendedor && !vendedor && (
              <p className="text-sm text-slate-400 italic">Sin vendedor asignado</p>
            )}
            {!loadingVendedor && !errorVendedor && vendedor && (
              <dl className="space-y-3">
                <Field label="Nombre" value={vendedor.desPersonal} />
                <Field label="Cargo" value={vendedor.cargo} />
                <Field label="Teléfono" value={vendedor.telefono || null} />
                {fuerzaActual && (
                  <>
                    <Field
                      label="Días de visita"
                      value={formatDiasVisita(fuerzaActual.diasVisita)}
                    />
                    <Field
                      label="Frecuencia"
                      value={formatPeriodicidad(fuerzaActual.periodicidadVisita)}
                    />
                  </>
                )}
              </dl>
            )}
          </SectionCard>
        </div>

        {/* Sección 6 — Mis Productos Frecuentes */}
        <SectionCard title="Mis Productos Frecuentes">
          {loadingDashboard && <SkeletonSection />}
          {!loadingDashboard && topProductos.length === 0 && (
            <p className="text-sm text-slate-400 italic">Sin datos de compras en los últimos 6 meses</p>
          )}
          {!loadingDashboard && topProductos.length > 0 && (
            <div className="space-y-2">
              {topProductos.map((p, i) => (
                <div key={p.idArticulo} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                  <span className="shrink-0 w-6 h-6 rounded-full bg-slate-100 text-slate-500 text-xs font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <span className="flex-1 text-sm text-slate-800 font-medium truncate">{p.dsArticulo}</span>
                  <span className="shrink-0 text-xs text-slate-500 tabular-nums">{p.totalCantidad} bultos</span>
                  <Link
                    href={`/catalog?busqueda=${encodeURIComponent(p.dsArticulo)}`}
                    className="shrink-0 text-xs font-semibold text-[#1B3A6B] hover:underline"
                  >
                    Ver
                  </Link>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* Sección 5 — Mi Evolución de Compras */}
        <SectionCard title="Mi Evolución de Compras — Últimos 6 meses">
          {loadingDashboard && (
            <div className="h-40 bg-slate-100 rounded-lg animate-pulse" />
          )}
          {!loadingDashboard && evolucionMensual.every(d => d.value === 0) && (
            <p className="text-sm text-slate-400 italic">Sin compras en los últimos 6 meses</p>
          )}
          {!loadingDashboard && evolucionMensual.some(d => d.value > 0) && (
            <BarChart data={evolucionMensual} />
          )}
        </SectionCard>

        {/* Sección 4 — Mis Últimas Compras */}
        <SectionCard title="Mis Últimas Compras">
          {loadingVentas && (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map(i => (
                <div key={i} className="border border-slate-100 rounded-lg p-3 space-y-2">
                  <div className="flex justify-between">
                    <div className="h-4 bg-slate-200 rounded w-48" />
                    <div className="h-4 bg-slate-200 rounded w-20" />
                  </div>
                  <div className="h-3 bg-slate-200 rounded w-32" />
                  <div className="h-3 bg-slate-200 rounded w-64" />
                </div>
              ))}
            </div>
          )}

          {errorVentas && <SectionError />}

          {!loadingVentas && !errorVentas && ventas.length === 0 && (
            <p className="text-sm text-slate-400 italic">Sin compras en los últimos 90 días</p>
          )}

          {!loadingVentas && !errorVentas && ventas.length > 0 && (
            <div className="space-y-3">
              {ventas.map(v => (
                <div
                  key={v.key}
                  className={`border rounded-lg p-3 space-y-2 ${v.anulado ? 'border-red-100 bg-red-50/40' : 'border-slate-100'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {v.dsDocumento} {nroComprobante(v)}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">{formatFecha(v.fecha)}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-[#1B3A6B]">
                        {formatPrecio(v.subtotalFinal)}
                      </p>
                      {v.anulado && (
                        <span className="text-xs font-semibold text-red-600">ANULADO</span>
                      )}
                    </div>
                  </div>

                  <ul className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-2">
                    {v.articulos.slice(0, 5).map((a, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span className="truncate">{a.dsArticulo}</span>
                        <span className="shrink-0 tabular-nums text-slate-500">
                          ×{a.cantidad} · {formatPrecio(a.precioUnitarioNeto)}
                        </span>
                      </li>
                    ))}
                    {v.articulos.length > 5 && (
                      <li className="text-slate-400 italic">
                        +{v.articulos.length - 5} artículo{v.articulos.length - 5 !== 1 ? 's' : ''} más
                      </li>
                    )}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

      </main>
    </div>
  )
}
