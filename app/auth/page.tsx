// TODO (Fase 2): Implementar autenticación via Supabase magic link.
// El flujo será:
//   1. Usuario ingresa su email
//   2. Supabase envía un magic link
//   3. Al confirmar, se crea la sesión con el idCliente del cliente asociado al email
// Variables requeridas: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY

export default function AuthPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4">
      <p className="text-gray-500 text-sm">Autenticación — próximamente (Fase 2)</p>
    </div>
  )
}
