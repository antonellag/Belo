/**
 * Beneficios de la pestaña Menú. Todos son DE EJEMPLO para la demo: las marcas son reales,
 * pero los descuentos, topes y días son inventados.
 */
export type PayMethodId = 'local' | 'lux' | 'qr' | 'beli';

export const PAY_METHOD_LABEL: Record<PayMethodId, string> = {
  local: 'Tarjeta Local',
  lux: 'Global LUX',
  qr: 'Pago con QR',
  beli: 'Beli Card',
};

export type Benefit = {
  id: string;
  brand: string;
  emoji: string;
  /**
   * Sitio oficial de la marca: de ahí sale su logo real (ícono del sitio, vía el servicio de íconos de Google).
   * Si no tiene (por ejemplo, "Hospedajes", que no es una marca) o no carga, se ve el emoji.
   */
  site?: string;
  /** Marcas de belo: usan el logo de belo guardado en la app. */
  own?: boolean;
  /** Color de la marca para la tarjeta. */
  color: string;
  category: string;
  discount: string;
  title: string;
  method: PayMethodId;
  /** Cuándo vale. */
  when: string;
  cap?: string;
  conditions: string;
};

export const BENEFITS: Benefit[] = [
  { id: 'b_ypf', site: 'app.ypf.com', brand: 'YPF', emoji: '⛽', color: '#1E4FB8', category: 'Combustible', discount: '10%', title: 'en combustible', method: 'local', when: 'Todos los miércoles', cap: 'Tope $ 5.000 por mes', conditions: 'En estaciones YPF de todo el país, pagando con la Tarjeta Local física o virtual.' },
  { id: 'b_hardrock', site: 'hardrock.com', brand: 'Hard Rock Café', emoji: '🎸', color: '#7A1E2B', category: 'Gastronomía', discount: '25%', title: 'en tu cuenta', method: 'lux', when: 'Todos los días', conditions: 'En los Hard Rock Café del exterior, pagando con la Global LUX. Sin impuestos argentinos.' },
  { id: 'b_pedidosya', site: 'pedidosya.com.ar', brand: 'PedidosYa', emoji: '🛵', color: '#E8173C', category: 'Delivery', discount: '30%', title: 'en tu pedido', method: 'local', when: 'Jueves y viernes', cap: 'Tope $ 3.000 por pedido', conditions: 'En restaurantes adheridos de la app de PedidosYa, pagando con la Tarjeta Local.' },
  { id: 'b_hoteles', brand: 'belo travel', own: true, emoji: '🏨', color: '#5A34F0', category: 'Viajes', discount: '15%', title: 'en hoteles y alquileres', method: 'lux', when: 'Reservando hasta el 31/12', conditions: 'En hoteles y alquileres temporarios reservados desde belo travel, la app de viajes de belo, pagando con la Global LUX.' },
  { id: 'b_cabify', site: 'cabify.com', brand: 'Cabify', emoji: '🚗', color: '#6C4BF5', category: 'Movilidad', discount: '20%', title: 'en tus viajes', method: 'local', when: 'De lunes a viernes', cap: 'Tope $ 4.000 por mes', conditions: 'En viajes dentro de Argentina, con la Tarjeta Local cargada en la app de Cabify.' },
  { id: 'b_coto', site: 'cotodigital3.com.ar', brand: 'Coto', emoji: '🛒', color: '#C8102E', category: 'Supermercados', discount: '15%', title: 'en el súper', method: 'qr', when: 'Todos los sábados', cap: 'Tope $ 8.000 por mes', conditions: 'En sucursales Coto, pagando con QR desde belo.' },
  { id: 'b_starbucks', site: 'starbucks.com', brand: 'Starbucks', emoji: '☕', color: '#00704A', category: 'Gastronomía', discount: '2x1', title: 'en cafés', method: 'qr', when: 'Martes', conditions: 'En bebidas de la carta, pagando con QR desde belo. Una promo por día.' },
  { id: 'b_cinemark', site: 'cinemark.com', brand: 'Cinemark', emoji: '🎬', color: '#B3002D', category: 'Entretenimiento', discount: '2x1', title: 'en entradas', method: 'local', when: 'De lunes a miércoles', conditions: 'En entradas 2D, comprando online con la Tarjeta Local.' },
  { id: 'b_steam', site: 'store.steampowered.com', brand: 'Steam', emoji: '🎮', color: '#1B2838', category: 'Entretenimiento', discount: '10%', title: 'en gift cards', method: 'beli', when: 'Todos los días', conditions: 'Comprando gift cards de Steam desde belo con la Beli Card.' },
  { id: 'b_farmacity', site: 'farmacity.com.ar', brand: 'Farmacity', emoji: '💊', color: '#00A3AD', category: 'Salud', discount: '20%', title: 'en perfumería', method: 'local', when: 'Todos los lunes', cap: 'Tope $ 3.500 por mes', conditions: 'En perfumería y cuidado personal, pagando con la Tarjeta Local.' },
  { id: 'b_aerolineas', site: 'aerolineas.com.ar', brand: 'Aerolíneas Argentinas', emoji: '✈️', color: '#0A3A7A', category: 'Viajes', discount: '6 cuotas', title: 'sin interés', method: 'local', when: 'Todos los días', conditions: 'En vuelos de cabotaje, pagando con la Tarjeta Local.' },
  { id: 'b_spotify', site: 'spotify.com', brand: 'Spotify', emoji: '🎧', color: '#1DB954', category: 'Entretenimiento', discount: '3 meses', title: 'de Premium gratis', method: 'beli', when: 'Para cuentas nuevas', conditions: 'Suscribiéndote con la Beli Card: Beli la paga sola dentro de su presupuesto.' },
];

export const CATEGORIES = [...new Set(BENEFITS.map((b) => b.category))];
export const BRANDS = [...new Set(BENEFITS.map((b) => b.brand))];
