import { chessGet } from '@/lib/chess-client'

// Fuerza una autenticación contra el ERP y confirma que la sesión es válida.
// Útil para health-checks; las credenciales nunca salen del servidor.
export async function GET() {
  try {
    // Cualquier endpoint liviando sirve para verificar sesión
    await chessGet('/articulos/', { articulo: '', anulado: 'false' })
    return Response.json({ ok: true })
  } catch (err) {
    return Response.json(
      { ok: false, error: (err as Error).message },
      { status: 500 }
    )
  }
}
