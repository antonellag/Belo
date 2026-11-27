/**
 * Datos del recorrido Enviar: monedas, formas de enviar, dólares cripto y redes, destinatarios guardados
 * y validaciones de cada formato. Todo simulado para la demo: ningún dato es real.
 */
export type SendCurrency = 'ars' | 'usd';
export type SendMethod = 'belotag' | 'transferencia' | 'wallet' | 'cuenta' | 'airtm' | 'payoneer';

export const CURRENCIES: Record<SendCurrency, { code: 'ARS' | 'USD'; label: string; name: string; symbol: string }> = {
  ars: { code: 'ARS', label: 'ARS', name: 'Pesos', symbol: '$' },
  usd: { code: 'USD', label: 'USDT', name: 'Dólar digital', symbol: '₮' },
};

export type MethodInfo = { id: SendMethod; badge: string; title: string; detail: string };

export const METHODS: Record<SendCurrency, MethodInfo[]> = {
  ars: [
    { id: 'belotag', badge: '$', title: 'A una cuenta belo', detail: 'Con su belotag, al instante y sin costo' },
    { id: 'transferencia', badge: 'CBU', title: 'Transferencia', detail: 'CBU, CVU, alias o cuenta bancaria' },
  ],
  usd: [
    { id: 'belotag', badge: '$', title: 'A una cuenta belo', detail: 'Con su belotag, al instante y sin costo' },
    { id: 'wallet', badge: '₮', title: 'A una wallet', detail: 'USDT o USDC, en la red que elijas' },
    { id: 'cuenta', badge: 'CBU', title: 'A un banco o billetera de Argentina', detail: 'CBU, CVU o alias de una cuenta en dólares' },
    { id: 'airtm', badge: 'Airtm', title: 'Airtm', detail: 'Al email de su cuenta de Airtm' },
    { id: 'payoneer', badge: 'Pay', title: 'Payoneer', detail: 'Al email de su cuenta de Payoneer' },
  ],
};

/** Dólares cripto que se pueden mandar a una wallet, con su red. */
export type WalletAsset = { id: string; coin: 'USDT' | 'USDC'; network: string; fee: number; kind: 'tron' | 'evm' | 'solana' };

export const WALLET_ASSETS: WalletAsset[] = [
  { id: 'usdt-tron', coin: 'USDT', network: 'Tron (TRC-20)', fee: 1, kind: 'tron' },
  { id: 'usdt-eth', coin: 'USDT', network: 'Ethereum (ERC-20)', fee: 4, kind: 'evm' },
  { id: 'usdt-polygon', coin: 'USDT', network: 'Polygon', fee: 0.5, kind: 'evm' },
  { id: 'usdc-eth', coin: 'USDC', network: 'Ethereum (ERC-20)', fee: 4, kind: 'evm' },
  { id: 'usdc-polygon', coin: 'USDC', network: 'Polygon', fee: 0.5, kind: 'evm' },
  { id: 'usdc-solana', coin: 'USDC', network: 'Solana', fee: 0.5, kind: 'solana' },
];

/** Destinatarios que ya se usaron (simulados). */
export type Recipient = { id: string; name: string; value: string; detail: string; /** Solo wallets: en qué red está. */ kind?: WalletAsset['kind'] };

export const SAVED: Record<string, Recipient[]> = {
  belotag: [
    { id: 'r_martin', name: 'Martín Gómez', value: '$martingomez', detail: 'Le enviaste el 20 nov' },
    { id: 'r_lucia', name: 'Lucía Fernández', value: '$lu.fernandez', detail: 'Le enviaste el 2 nov' },
    { id: 'r_caro', name: 'Carolina Ríos', value: '$caro.rios', detail: 'Le enviaste el 14 oct' },
  ],
  transferencia: [
    { id: 'r_alquiler', name: 'Martín Gómez', value: 'martin.gomez.casa', detail: 'Alias · Banco Galicia' },
    { id: 'r_expensas', name: 'Administración Ruiz', value: 'adm.ruiz.expensas', detail: 'Alias · Banco Santander' },
    { id: 'r_nacion', name: 'Tu cuenta en Banco Nación', value: '0110599520000001234567', detail: 'CBU · cuenta propia' },
  ],
  cuenta: [{ id: 'r_galicia_usd', name: 'Tu cuenta en dólares', value: '0070999030004012345678', detail: 'CBU · Banco Galicia' }],
  wallet: [
    { id: 'r_binance', name: 'Tu wallet de Binance', value: 'TQ7xYb2mK9pLr4WvN8sZc3HdF5gJ1aEuQ6', detail: 'USDT · Tron', kind: 'tron' },
    { id: 'r_ledger', name: 'Ledger', value: '0x8a3F2b91C4d7E6f05A1b9C8d2E3f4A5b6C7df21c', detail: 'USDC · Ethereum', kind: 'evm' },
  ],
  airtm: [{ id: 'r_airtm', name: 'Studio Nórdico', value: 'pagos@studionordico.example', detail: 'Airtm' }],
  payoneer: [{ id: 'r_payoneer', name: 'Lumen Labs', value: 'finance@lumenlabs.example', detail: 'Payoneer' }],
};

/** Valor de ejemplo que "lee" el QR simulado (en el teléfono se usaría la cámara). */
export const QR_DEMO: Record<string, string> = {
  belotag: '$juli.benitez',
  wallet_tron: 'TJk4ZsQ8nV2mW7xR5pL9cB3hF6dY1aGeTu',
  wallet_evm: '0x4B7e9C2a1D8f3E6b5A0c9D8e7F6a5B4c3D2e1F0a',
  wallet_solana: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const B58 = /^[1-9A-HJ-NP-Za-km-z]+$/;

/** Valida lo que pega la persona. Devuelve un error legible o null si está bien. */
export function validate(method: SendMethod, value: string, asset?: WalletAsset): string | null {
  const v = value.trim();
  if (!v) return 'Completá el destino.';
  switch (method) {
    case 'belotag':
      return /^\$?[a-z0-9._]{3,20}$/i.test(v) ? null : 'Un belotag tiene entre 3 y 20 letras, números, puntos o guiones bajos.';
    case 'transferencia':
    case 'cuenta':
      if (/^\d+$/.test(v)) return v.length === 22 ? null : 'El CBU o CVU tiene 22 números.';
      return /^[a-z0-9.-]{6,20}$/i.test(v) ? null : 'El alias tiene entre 6 y 20 letras, números, puntos o guiones.';
    case 'wallet':
      if (asset?.kind === 'tron') return /^T/.test(v) && v.length === 34 && B58.test(v) ? null : 'Una dirección de Tron empieza con T y tiene 34 caracteres.';
      if (asset?.kind === 'evm') return /^0x[0-9a-f]{40}$/i.test(v) ? null : 'Una dirección de esta red empieza con 0x y tiene 42 caracteres.';
      return v.length >= 32 && v.length <= 44 && B58.test(v) ? null : 'Revisá la dirección de Solana: tiene entre 32 y 44 caracteres.';
    case 'airtm':
    case 'payoneer':
      return EMAIL_RE.test(v) ? null : 'Escribí un email válido.';
  }
}

/** Cómo se llama el destino en cada caso, para los textos de la pantalla. */
export const DESTINATION_LABEL: Record<SendMethod, { title: string; placeholder: string; qr: boolean; savedTitle: string }> = {
  belotag: { title: '¿A qué belotag?', placeholder: '$belotag', qr: true, savedTitle: 'Ya le enviaste' },
  transferencia: { title: '¿A qué cuenta?', placeholder: 'CBU, CVU o alias', qr: false, savedTitle: 'Tus cuentas guardadas' },
  cuenta: { title: '¿A qué cuenta en dólares?', placeholder: 'CBU, CVU o alias', qr: false, savedTitle: 'Tus cuentas guardadas' },
  wallet: { title: '¿A qué dirección?', placeholder: 'Pegá la dirección', qr: true, savedTitle: 'Ya enviaste a' },
  airtm: { title: '¿A qué cuenta de Airtm?', placeholder: 'Email de Airtm', qr: false, savedTitle: 'Ya enviaste a' },
  payoneer: { title: '¿A qué cuenta de Payoneer?', placeholder: 'Email de Payoneer', qr: false, savedTitle: 'Ya enviaste a' },
};

export const METHOD_NAME: Record<SendMethod, string> = {
  belotag: 'belotag',
  transferencia: 'transferencia',
  cuenta: 'transferencia en dólares',
  wallet: 'wallet',
  airtm: 'Airtm',
  payoneer: 'Payoneer',
};
