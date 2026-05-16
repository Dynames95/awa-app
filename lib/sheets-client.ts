import { google } from 'googleapis'
import type { Pedido } from '@/types'

function getAuth() {
  return new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  })
}

export async function appendPedido(pedido: Pedido): Promise<void> {
  const auth = getAuth()
  const sheets = google.sheets({ version: 'v4', auth })

  const spreadsheetId = process.env.GOOGLE_SHEET_ID!
  const tab = process.env.GOOGLE_SHEET_PEDIDOS_TAB ?? 'Pedidos'

  // Una fila por línea del pedido
  const rows = pedido.lineas.map(linea => [
    pedido.timestamp,
    pedido.idPedido,
    pedido.idCliente,
    pedido.nombreCliente,
    linea.idArticulo,
    linea.desArticulo,
    linea.cantBultos,
    linea.cantUnidades,
    linea.precioBulto,
    linea.bonificacion,
    linea.cantBonificada,
    linea.subtotalNeto,
    linea.promocionesAplicadas,
    pedido.observaciones ?? '',
  ])

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${tab}!A:N`,
    valueInputOption: 'RAW',
    requestBody: { values: rows },
  })
}
