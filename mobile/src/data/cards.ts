/**
 * Las tres tarjetas de la persona. Números, vencimientos, códigos y PIN son DE EJEMPLO.
 */
import type { CardKind } from '@/components/cards/CardArt';

export type CardFormat = 'virtual' | 'fisica';

export type CardData = { number: string; expiry: string; cvv: string; pin?: string };

export type CardInfo = {
  kind: CardKind;
  name: string;
  network: string;
  formats: CardFormat[];
  description: string;
  data: Partial<Record<CardFormat, CardData>>;
  benefits: string[];
};

export const CARDS: CardInfo[] = [
  {
    kind: 'local',
    name: 'Tarjeta Local',
    network: 'Mastercard prepaga',
    formats: ['virtual', 'fisica'],
    description: 'Para tus compras en Argentina, con tus pesos.',
    data: {
      virtual: { number: '5412 7590 3318 7704', expiry: '08/30', cvv: '318' },
      fisica: { number: '5412 7590 6624 1180', expiry: '08/30', cvv: '905', pin: '4827' },
    },
    benefits: ['Cashback en cripto en cada compra', 'Descuentos en comercios adheridos', 'Pagá con QR en todo el país'],
  },
  {
    kind: 'lux',
    name: 'Tarjeta Global LUX',
    network: 'Visa Platinum',
    formats: ['virtual'],
    description: 'Para comprar en el exterior, sin impuestos, con tus dólares digitales.',
    data: { virtual: { number: '4970 1184 6620 2991', expiry: '11/29', cvv: '742' } },
    benefits: ['Sin impuestos en compras del exterior', 'Apple Pay y Google Pay', 'Se paga con tus dólares digitales'],
  },
  {
    kind: 'beli',
    name: 'Beli Card',
    network: 'Mastercard World Elite',
    formats: ['virtual'],
    description: 'La plata que administra Beli: rinde, paga tus suscripciones y tus metas.',
    data: { virtual: { number: '5522 0410 9937 4822', expiry: '12/31', cvv: '506' } },
    benefits: ['Rinde mientras no la usás', 'Paga tus suscripciones y tus metas', 'Presupuesto mensual y la congelás cuando quieras'],
  },
];

export const cardByKind = (k: string) => CARDS.find((c) => c.kind === k);
export const FORMAT_LABEL: Record<CardFormat, string> = { virtual: 'Virtual', fisica: 'Física' };
