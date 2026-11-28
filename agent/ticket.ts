/**
 * Dividir un ticket por Belo Air: la foto (o el ticket de ejemplo) + una indicación («yo pedí la milanesa…»).
 *
 * Quién hace qué:
 *  - La IA solo LEE: los renglones del ticket y a quién asigna la indicación cada renglón.
 *  - Las cuentas las hace el motor con reglas: lo compartido se divide en partes iguales, la propina
 *    en proporción a lo que consumió cada una, y se avisa si los renglones no suman el total.
 *  - Nada se mueve acá: la app manda la propuesta a las Belis de cada una y cada dueña la aprueba.
 */
import { asOwner, forOwner } from './owner';
import type Anthropic from '@anthropic-ai/sdk';

import { round2 } from './engine';
import { AgentUnavailable, extract } from './runner';
import { FX_SHARED, SHARED_FRIENDS } from './seed';
import type { AgentMessage, SplitPart, Ticket, TicketItem, TicketSplit, World } from './types';

/** El ticket de la demo: una cervecería en Palermo, con servicio de mesa. */
export const SAMPLE_TICKET: Ticket = {
  store: 'Cervecería del Puerto · Palermo',
  items: [
    { id: 'i1', name: 'Milanesa napolitana', qty: 1, amountArs: 16800 },
    { id: 'i2', name: 'Hamburguesa doble', qty: 1, amountArs: 15200 },
    { id: 'i3', name: 'Ensalada César', qty: 1, amountArs: 12400 },
    { id: 'i4', name: 'Papas con cheddar', qty: 1, amountArs: 9600 },
    { id: 'i5', name: 'Pinta IPA', qty: 3, amountArs: 18600 },
    { id: 'i6', name: 'Agua con gas', qty: 1, amountArs: 3400 },
  ],
  tipArs: 7600,
  totalArs: 83600,
  source: 'ejemplo',
};

export type Who = 'anto' | 'lu' | 'cami';
const ALL: Who[] = ['anto', 'lu', 'cami'];

export const MEMBERS = [
  { id: 'anto' as const, name: 'Anto', flag: '🇦🇷', belotag: '$antogisegon', currency: 'ARS' as const },
  ...SHARED_FRIENDS.map((f) => ({ id: f.id as Who, name: f.name, flag: f.flag, belotag: f.belotag, currency: f.currency })),
];

export const norm = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/**
 * Sin IA: asigna con palabras clave. Cada frase de la indicación tiene una dueña («yo», «Lu», «Cami»)
 * y se queda con los renglones que nombra. Lo que nadie nombra, se comparte entre las tres.
 */
export function assignByKeywords(items: TicketItem[], instruction: string): Record<string, Who[]> {
  const out: Record<string, Who[]> = {};
  const PEOPLE: [Who, RegExp][] = [
    ['lu', /\blu\b/g],
    ['cami', /\bcami\b/g],
    ['anto', /\b(yo|pedi|mio|mia|mios|mias|me|comi)\b/g],
  ];
  for (const clause of norm(instruction).split(/[,.;]| y (?=(?:las?|los?|el|un|una) )/)) {
    if (/(lo demas|el resto|entre las tres|entre todas)/.test(clause)) continue;
    const mentions = PEOPLE.flatMap(([who, re]) => [...clause.matchAll(re)].map((m) => ({ who, at: m.index ?? 0 })));
    if (!mentions.length) continue;
    for (const it of items) {
      const words = norm(it.name)
        .split(/\s+/)
        .filter((w) => w.length >= 4);
      // Alcanza con el comienzo de la palabra: «mila» es la milanesa.
      const at = Math.max(...words.map((w) => clause.search(new RegExp(`\\b${w.slice(0, 4)}`))));
      if (at < 0) continue;
      if (/compart/.test(clause)) {
        // «las papas las compartimos Lu y yo»: quienes se nombran después del renglón (y Anto, si dice «compartimos»).
        const after = new Set(mentions.filter((m) => m.at > at).map((m) => m.who));
        if (/compartimos/.test(clause)) after.add('anto');
        if (after.size) out[it.id] = [...after];
        continue;
      }
      // Si no, la persona nombrada más cerca del renglón.
      out[it.id] = [mentions.reduce((a, b) => (Math.abs(b.at - at) < Math.abs(a.at - at) ? b : a)).who];
    }
  }
  return out;
}

/** Las cuentas: cada renglón entre quienes lo consumieron; la propina, en proporción. */
export function computeSplit(world: World, ticket: Ticket, assign: Record<string, Who[]>): { parts: SplitPart[]; notes: string[] } {
  const notes: string[] = [];
  const base: Record<Who, number> = { anto: 0, lu: 0, cami: 0 };
  const items: Record<Who, string[]> = { anto: [], lu: [], cami: [] };
  for (const it of ticket.items) {
    const who = assign[it.id]?.length ? assign[it.id] : ALL;
    for (const w of who) {
      base[w] += it.amountArs / who.length;
      items[w].push(who.length === 1 ? it.name : `${it.name} (compartido)`);
    }
  }
  const itemsSum = ticket.items.reduce((s, i) => s + i.amountArs, 0);
  const expected = itemsSum + ticket.tipArs;
  if (Math.abs(expected - ticket.totalArs) > Math.max(10, ticket.totalArs * 0.01)) {
    notes.push(`Los renglones más la propina suman $ ${Math.round(expected).toLocaleString('es-AR')} y el total del ticket dice $ ${Math.round(ticket.totalArs).toLocaleString('es-AR')}. Dividí lo que dicen los renglones: revisalo antes de mandar.`);
  }
  if (ticket.tipArs > 0) notes.push('La propina se reparte en proporción a lo que consumió cada una.');
  const parts: SplitPart[] = MEMBERS.map((m) => {
    const own = base[m.id];
    const amountArs = Math.round(own + (itemsSum > 0 ? (ticket.tipArs * own) / itemsSum : ticket.tipArs / 3));
    const usd = amountArs / world.fx.usdArsSell;
    const local = m.currency === 'ARS' ? { currency: 'ARS' as const, amount: amountArs } : m.currency === 'BRL' ? { currency: 'BRL' as const, amount: round2(usd * FX_SHARED.BRL) } : { currency: 'COP' as const, amount: Math.round(usd * FX_SHARED.COP) };
    return { memberId: m.id, name: m.name, flag: m.flag, belotag: m.belotag, amountArs, local, items: items[m.id] };
  });
  // El redondeo a pesos enteros puede dejar $ 1 suelto: va a quien pagó (Anto), así suma exacto.
  const diff = Math.round(itemsSum + ticket.tipArs) - parts.reduce((a, p) => a + p.amountArs, 0);
  if (diff) parts[0].amountArs += diff;
  if (diff && parts[0].local.currency === 'ARS') parts[0].local.amount = parts[0].amountArs;
  return { parts, notes };
}

const READ_TOOL: Anthropic.Beta.Messages.BetaTool = {
  name: 'leer_ticket',
  description: 'Devuelve los renglones del ticket y a quién corresponde cada uno según la indicación.',
  input_schema: {
    type: 'object',
    properties: {
      legible: { type: 'boolean', description: 'false si la foto no es un ticket o no se puede leer.' },
      store: { type: 'string', description: 'Nombre del comercio, tal como figura. Vacío si no figura.' },
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            qty: { type: 'number' },
            amountArs: { type: 'number', description: 'Importe total del renglón en pesos, sin separadores.' },
            who: { type: 'array', items: { type: 'string', enum: ['anto', 'lu', 'cami'] }, description: 'Quiénes lo consumieron según la indicación. Vacío si la indicación no lo dice (se comparte entre las tres).' },
          },
          required: ['name', 'qty', 'amountArs', 'who'],
        },
      },
      tipArs: { type: 'number', description: 'Propina o servicio de mesa en pesos; 0 si no figura.' },
      totalArs: { type: 'number', description: 'Total del ticket en pesos.' },
    },
    required: ['legible', 'store', 'items', 'tipArs', 'totalArs'],
  },
};

const READ_SYSTEM = `Leés tickets de bares y restaurantes de Argentina para dividir la cuenta entre Anto (quien usa la app; "yo" es Anto), Lu y Cami.
- Copiá los renglones y los importes tal cual figuran. No inventes renglones ni importes: si algo no se lee, no lo pongas.
- "who" sale SOLO de la indicación. Si la indicación no dice de quién es un renglón, dejalo vacío.
- Si la imagen no es un ticket o no se lee, legible=false.`;

type Read = { legible: boolean; store: string; items: { name: string; qty: number; amountArs: number; who?: Who[] }[]; tipArs: number; totalArs: number };

export function negotiation(parts: SplitPart[], ticket: Ticket): AgentMessage[] {
  const money = (p: SplitPart) => (p.local.currency === 'BRL' ? `R$ ${p.local.amount.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : p.local.currency === 'COP' ? `COP ${p.local.amount.toLocaleString('es-AR')}` : `$ ${p.local.amount.toLocaleString('es-AR')}`);
  const log: AgentMessage[] = [{ from: 'Beli de Anto', text: `Encontré a Lu y Cami cerca por Belo Air. Anto pagó ${ticket.store || 'la cuenta'}: $ ${ticket.totalArs.toLocaleString('es-AR')}. Les paso a cada una su parte.` }];
  for (const p of parts.filter((x) => x.memberId !== 'anto')) {
    log.push({ from: `Beli de ${p.name}`, text: `Recibido. A ${p.name} le tocan $ ${p.amountArs.toLocaleString('es-AR')}: lo paga desde ${p.local.currency === 'BRL' ? 'sus reales' : p.local.currency === 'COP' ? 'sus pesos colombianos' : 'su cuenta'} (${money(p)}). Se lo muestro para que lo apruebe con Face ID.` });
  }
  return log;
}

/** Lee el ticket (foto con IA, o el de ejemplo) y arma la propuesta. No cambia la cuenta. */
export async function splitTicket(world: World, input: { image?: { data: string; mediaType: string }; instruction: string }): Promise<TicketSplit> {
  const instruction = input.instruction.trim().slice(0, 400);
  const notes: string[] = [];
  let ticket: Ticket = SAMPLE_TICKET;
  let assign: Record<string, Who[]> = {};
  let engine: 'claude' | 'guion' = 'guion';

  try {
    const content: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
    if (input.image) content.push({ type: 'image', source: { type: 'base64', media_type: input.image.mediaType as 'image/jpeg', data: input.image.data } });
    else content.push({ type: 'text', text: `Ticket (texto):\n${SAMPLE_TICKET.items.map((i) => `${i.qty} x ${i.name} $ ${i.amountArs}`).join('\n')}\nServicio de mesa $ ${SAMPLE_TICKET.tipArs}\nTotal $ ${SAMPLE_TICKET.totalArs}` });
    content.push({ type: 'text', text: forOwner(world, `Indicación de Anto: «${instruction || 'Dividilo entre las tres.'}»`) });
    const r = await extract<Read>({ system: forOwner(world, READ_SYSTEM), content, tool: READ_TOOL });
    if (input.image && (!r.legible || !r.items?.length)) {
      notes.push('No pude leer bien la foto, así que usé el ticket de ejemplo. Probá con más luz y el ticket entero.');
      assign = assignByKeywords(SAMPLE_TICKET.items, instruction);
    } else {
      const items = (r.items ?? []).filter((i) => i.amountArs > 0).map((i, k) => ({ id: `i${k + 1}`, name: String(i.name).slice(0, 60), qty: Math.max(1, Math.round(i.qty || 1)), amountArs: Math.round(i.amountArs), who: (i.who ?? []).filter((w): w is Who => ALL.includes(w)) }));
      if (input.image) {
        const itemsSum = items.reduce((s, i) => s + i.amountArs, 0);
        ticket = { store: r.store || 'Ticket', items: items.map(({ who: _w, ...i }) => i), tipArs: Math.max(0, Math.round(r.tipArs || 0)), totalArs: Math.round(r.totalArs || itemsSum), source: 'foto' };
      }
      // En el de ejemplo, los renglones son los nuestros (la IA solo asigna); se cruzan por nombre.
      for (const [k, it] of items.entries()) {
        if (!it.who.length) continue;
        const match = input.image ? ticket.items[k] : (ticket.items.find((t) => norm(t.name) === norm(it.name)) ?? ticket.items[k]);
        if (match) assign[match.id] = it.who;
      }
      engine = 'claude';
    }
  } catch (e) {
    if (!(e instanceof AgentUnavailable)) throw e;
    if (input.image) notes.push('Sin IA no puedo leer fotos: usé el ticket de ejemplo.');
    assign = assignByKeywords(SAMPLE_TICKET.items, instruction);
  }

  const split = computeSplit(world, ticket, assign);
  notes.push(...split.notes);
  if (ticket.source === 'foto') notes.push('Leí la foto con IA: revisá los renglones antes de mandar.');
  notes.push('Lu y Cami, sus Belis y la cercanía por Belo Air están simuladas en la demo.');
  return asOwner(world, { ticket, instruction, parts: split.parts, notes, log: negotiation(split.parts, ticket), engine });
}
