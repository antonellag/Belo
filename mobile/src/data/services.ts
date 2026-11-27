/**
 * Mercado de servicios (pestaña Menú): todo lo que se puede hacer con belo además de lo principal de la home.
 * `route` = funciona en la demo; sin route, queda listo para conectar.
 */
export type Service = { id: string; emoji: string; title: string; detail: string; route?: '/servicios/pagar' | '/servicios/arca' | '/qr' | '/air' | '/enviar' | '/beli-card'; keywords?: string };
export type ServiceGroup = { id: string; title: string; items: Service[] };

export const SERVICE_GROUPS: ServiceGroup[] = [
  {
    id: 'pagos',
    title: 'Pagos y trámites',
    items: [
      { id: 'servicios', emoji: '💡', title: 'Pagar servicios', detail: 'Luz, gas, internet y expensas', route: '/servicios/pagar', keywords: 'luz gas agua internet expensas facturas' },
      { id: 'arca', emoji: '🧾', title: 'ARCA', detail: 'Monotributo e impuestos', route: '/servicios/arca', keywords: 'afip monotributo impuestos vep' },
      { id: 'recarga', emoji: '📱', title: 'Recargar celular', detail: 'Personal, Claro y Movistar', keywords: 'celular recarga' },
      { id: 'sube', emoji: '🚇', title: 'Cargar SUBE', detail: 'Subte, colectivo y tren', keywords: 'sube colectivo subte tren' },
      { id: 'patentes', emoji: '🚘', title: 'Patentes y multas', detail: 'Pagá sin moverte', keywords: 'patente multa auto' },
    ],
  },
  {
    id: 'viajes',
    title: 'Viajes y movilidad',
    items: [
      { id: 'hospedajes', emoji: '🏨', title: 'Hospedajes', detail: 'Hoteles y alquileres temporarios', keywords: 'hotel airbnb alojamiento viaje' },
      { id: 'vuelos', emoji: '✈️', title: 'Vuelos', detail: 'Pagá en pesos o dólares', keywords: 'vuelo pasaje avion' },
      { id: 'uber', emoji: '🚗', title: 'Uber y Cabify', detail: 'Cargá saldo y viajá', keywords: 'uber cabify taxi viaje' },
      { id: 'pix', emoji: '🇧🇷', title: 'Pix en Brasil', detail: 'Pagá con QR en tus vacaciones', route: '/qr', keywords: 'pix brasil qr' },
    ],
  },
  {
    id: 'entretenimiento',
    title: 'Gift cards y entretenimiento',
    items: [
      { id: 'juegos', emoji: '🎮', title: 'Gift cards de juegos', detail: 'Steam, PlayStation, Xbox y Nintendo', keywords: 'steam playstation xbox nintendo juegos gaming' },
      { id: 'streaming', emoji: '🎬', title: 'Streaming', detail: 'Netflix, Spotify y más', keywords: 'netflix spotify disney streaming' },
      { id: 'compras', emoji: '🛍️', title: 'Gift cards de compras', detail: 'Amazon, Google Play y App Store', keywords: 'amazon google play apple gift' },
      { id: 'entradas', emoji: '🎟️', title: 'Entradas', detail: 'Recitales, cine y teatro', keywords: 'entradas recital cine teatro' },
    ],
  },
  {
    id: 'plata',
    title: 'Tu plata',
    items: [
      { id: 'air', emoji: '📲', title: 'Belo Air', detail: 'Pedí y mandá plata acercando celulares', route: '/air', keywords: 'air cobrar' },
      { id: 'enviar', emoji: '↗️', title: 'Enviar a otro país', detail: 'A wallets, Airtm y Payoneer', route: '/enviar', keywords: 'enviar exterior wallet airtm payoneer' },
      { id: 'belicard', emoji: '✨', title: 'Beli Card', detail: 'La plata que administra Beli', route: '/beli-card', keywords: 'beli tarjeta agente' },
    ],
  },
];
