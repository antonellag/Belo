/**
 * Pagar con QR: países donde se puede pagar con belo, su cotización contra el dólar digital,
 * comercios de ejemplo para la demo y medios de pago. Cotizaciones ESTIMADAS y simuladas.
 */
export type QrCountry = {
  id: string;
  name: string;
  flag: string;
  currency: string;
  symbol: string;
  /** Cuántas unidades de la moneda local da 1 USDT. */
  perUsdt: number;
  /** Cómo se llama el QR en ese país. */
  network: string;
  decimals: number;
  /** Comercio de ejemplo que "lee" el visor en la demo. */
  demo: { merchant: string; amount: number };
};

export const QR_COUNTRIES: QrCountry[] = [
  { id: 'ar', name: 'Argentina', flag: '🇦🇷', currency: 'ARS', symbol: '$', perUsdt: 1450, network: 'QR interoperable', decimals: 0, demo: { merchant: 'Café Tortoni', amount: 8500 } },
  { id: 'br', name: 'Brasil', flag: '🇧🇷', currency: 'BRL', symbol: 'R$', perUsdt: 5.45, network: 'Pix', decimals: 2, demo: { merchant: 'Padaria Lagoa, Floripa', amount: 32 } },
  { id: 'co', name: 'Colombia', flag: '🇨🇴', currency: 'COP', symbol: 'COP$', perUsdt: 4050, network: 'Bre-B', decimals: 0, demo: { merchant: 'Juan Valdez Café', amount: 18000 } },
  { id: 'pe', name: 'Perú', flag: '🇵🇪', currency: 'PEN', symbol: 'S/', perUsdt: 3.75, network: 'Yape y Plin', decimals: 2, demo: { merchant: 'La Lucha Sanguchería', amount: 28 } },
  { id: 'bo', name: 'Bolivia', flag: '🇧🇴', currency: 'BOB', symbol: 'Bs', perUsdt: 6.96, network: 'QR Simple', decimals: 2, demo: { merchant: 'Café Typica, La Paz', amount: 45 } },
];

/** Cotización del peso argentino, para mostrar cuánto vale cada moneda en pesos. */
export const ARS_PER_USDT = 1450;

export type PayMethod = { id: string; title: string; detail: string };

/**
 * Medios para pagar con tu QR. Belo Lux es la tarjeta de la persona.
 * (La tarjeta de Beli es otra cosa: la plata que se le asigna al agente, y no se usa para pagar con QR).
 */
export const PAY_METHODS: PayMethod[] = [
  { id: 'lux', title: 'Belo Lux', detail: 'Tu tarjeta Visa internacional' },
  { id: 'ars', title: 'Pesos', detail: 'Desde tu cuenta en pesos' },
  { id: 'usdt', title: 'Dólar digital', detail: 'Se convierte al pagar' },
];
