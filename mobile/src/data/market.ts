/**
 * Portfolio y mercado de la demo. Todo SIMULADO: precios, variaciones e historiales son de ejemplo.
 * Las acciones (CEDEARs) se operarían con un socio registrado en la CNV.
 */
export type AssetClass = 'stable' | 'crypto' | 'stock' | 'gold';

export type MarketAsset = {
  id: string;
  symbol: string;
  name: string;
  cls: AssetClass;
  /** Precio en dólares. */
  priceUsd: number;
  /** Variación de las últimas 24 h, en %. */
  change24h: number;
  /** Rendimiento anual estimado (solo dólares digitales). */
  apy?: number;
  /** Precio de los últimos 14 días, para el gráfico chico. */
  spark: number[];
  /** Qué tan elegida es entre usuarios de belo (para ordenar "Las más elegidas"). */
  popularity: number;
};

/** Genera un historial suave y determinístico que termina en el precio actual. */
function spark(price: number, change: number, seed: number) {
  const out: number[] = [];
  let s = seed;
  const start = price / (1 + (change * 3) / 100);
  for (let i = 0; i < 14; i++) {
    s = (s * 9301 + 49297) % 233280;
    const noise = (s / 233280 - 0.5) * 0.03;
    out.push(start + ((price - start) * i) / 13 + price * noise);
  }
  out[13] = price;
  return out;
}

const A = (a: Omit<MarketAsset, 'spark'>, seed: number): MarketAsset => ({ ...a, spark: spark(a.priceUsd, a.change24h, seed) });

export const MARKET: MarketAsset[] = [
  A({ id: 'usdt', symbol: 'USDT', name: 'Tether', cls: 'stable', priceUsd: 1, change24h: 0, apy: 4.5, popularity: 100 }, 1),
  A({ id: 'usdc', symbol: 'USDC', name: 'USD Coin', cls: 'stable', priceUsd: 1, change24h: 0, apy: 4, popularity: 70 }, 2),
  A({ id: 'btc', symbol: 'BTC', name: 'Bitcoin', cls: 'crypto', priceUsd: 96420, change24h: 2.4, popularity: 95 }, 3),
  A({ id: 'eth', symbol: 'ETH', name: 'Ethereum', cls: 'crypto', priceUsd: 3380, change24h: -1.2, popularity: 80 }, 4),
  A({ id: 'sol', symbol: 'SOL', name: 'Solana', cls: 'crypto', priceUsd: 241, change24h: 5.8, popularity: 60 }, 5),
  A({ id: 'xaut', symbol: 'XAUT', name: 'Oro digital', cls: 'gold', priceUsd: 2655, change24h: 0.6, popularity: 40 }, 6),
  A({ id: 'meli', symbol: 'MELI', name: 'Mercado Libre', cls: 'stock', priceUsd: 20.1, change24h: 1.9, popularity: 85 }, 7),
  A({ id: 'aapl', symbol: 'AAPL', name: 'Apple', cls: 'stock', priceUsd: 15.8, change24h: 0.7, popularity: 78 }, 8),
  A({ id: 'nvda', symbol: 'NVDA', name: 'Nvidia', cls: 'stock', priceUsd: 6.9, change24h: 3.6, popularity: 75 }, 9),
  A({ id: 'ypf', symbol: 'YPF', name: 'YPF', cls: 'stock', priceUsd: 38.4, change24h: -2.1, popularity: 65 }, 10),
  A({ id: 'spy', symbol: 'SPY', name: 'S&P 500', cls: 'stock', priceUsd: 29.7, change24h: 0.4, popularity: 72 }, 11),
  A({ id: 'ko', symbol: 'KO', name: 'Coca-Cola', cls: 'stock', priceUsd: 15.2, change24h: -0.3, popularity: 45 }, 12),
];

export const marketById = (id: string) => MARKET.find((a) => a.id === id)!;

/** Lo que tiene Anto fuera de pesos y dólares (simulado). Cantidades en unidades del activo. */
export const HOLDINGS: { assetId: string; amount: number }[] = [
  { assetId: 'btc', amount: 0.0021 },
  { assetId: 'eth', amount: 0.045 },
  { assetId: 'meli', amount: 6 },
  { assetId: 'aapl', amount: 4 },
  { assetId: 'xaut', amount: 0.01 },
];

export const CLASS_LABEL: Record<AssetClass, string> = { stable: 'Dólar digital', crypto: 'Cripto', stock: 'Acciones (CEDEARs)', gold: 'Oro digital' };

/** Ideas para invertir: información general, no recomendaciones personalizadas. */
export const IDEAS = [
  { id: 'i_stable', title: 'Tus dólares, rindiendo', text: 'El dólar digital rinde alrededor de 4,5% anual estimado, sin hacer nada.', tag: 'Bajo riesgo' },
  { id: 'i_dca', title: 'Bitcoin de a poco', text: 'Comprar un monto fijo todos los meses reduce el impacto de las subas y bajas.', tag: 'Largo plazo' },
  { id: 'i_index', title: 'El mercado entero', text: 'Un CEDEAR del S&P 500 reparte tu plata entre 500 empresas de Estados Unidos.', tag: 'Diversificado' },
  { id: 'i_latam', title: 'Empresas de la región', text: 'Mercado Libre y YPF son de las más elegidas por usuarios de belo.', tag: 'Tendencia' },
];

/**
 * Lo que hacen otros usuarios de belo con cada activo en las últimas 24 h (SIMULADO).
 * `buyPct`: de cada 100 operaciones, cuántas fueron compras. `similarPct`: cuántos usuarios con un perfil
 * parecido al tuyo (freelancers que cobran en dólares) lo tienen.
 */
export const CROWD: Record<string, { buyPct: number; similarPct: number }> = {
  usdt: { buyPct: 64, similarPct: 81 },
  usdc: { buyPct: 55, similarPct: 22 },
  btc: { buyPct: 71, similarPct: 46 },
  eth: { buyPct: 58, similarPct: 24 },
  sol: { buyPct: 77, similarPct: 11 },
  xaut: { buyPct: 62, similarPct: 9 },
  meli: { buyPct: 68, similarPct: 33 },
  aapl: { buyPct: 60, similarPct: 21 },
  nvda: { buyPct: 74, similarPct: 18 },
  ypf: { buyPct: 41, similarPct: 15 },
  spy: { buyPct: 69, similarPct: 38 },
  ko: { buyPct: 52, similarPct: 7 },
};

/** Datos sueltos de la comunidad para "Lo que hacen otros" (SIMULADO). */
export const COMMUNITY = [
  { id: 'c_dca', stat: '1 de cada 3', text: 'freelancers como vos compra Bitcoin todos los meses, con un monto fijo.' },
  { id: 'c_spy', stat: '38%', text: 'de los perfiles parecidos al tuyo tiene el S&P 500. Es lo que más creció este mes.' },
  { id: 'c_idle', stat: '81%', text: 'tiene sus dólares digitales rindiendo en vez de quietos.' },
];
