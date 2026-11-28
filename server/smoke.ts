/**
 * Prueba de punta a punta del flujo de la demo, llamando a los handlers como lo haría la app:
 * mundo inicial → color → diagnóstico → respuestas → plan → activar → cobro USD 1.500 → aprobar → meta nueva.
 * `npm run test:agent` (usa Claude si hay clave; si no, modo guion).
 */
import { existsSync } from 'node:fs';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const call = async (path: string, body?: unknown) => {
  const mod = await import(`../api/beli/${path}`);
  const req = new Request(`http://local/api/beli/${path}`, body === undefined ? { method: 'GET' } : { method: 'POST', body: JSON.stringify(body) });
  const res: Response = await (body === undefined ? mod.GET : mod.POST)(req);
  const data = await res.json();
  if (!res.ok) throw new Error(`${path} → ${res.status} ${JSON.stringify(data)}`);
  return data;
};

const show = (title: string, r: { reply: { text: string; mood: string; cards: { type: string; operation?: { title: string; status: string; rule: string } }[] }; trace: { label: string; mcp: string }[]; engine: string }) => {
  console.log(`\n── ${title} [${r.engine}] ──`);
  console.log(`Beli (${r.reply.mood}): ${r.reply.text}`);
  for (const t of r.trace) console.log(`  · ${t.label}  [${t.mcp}]`);
  for (const c of r.reply.cards) console.log(`  ▸ ${c.type}${c.operation ? `: ${c.operation.title} — ${c.operation.status} (${c.operation.rule})` : ''}`);
};

async function main() {
const t0 = Date.now();
let { world } = await call('world');
let r = await call('decide', { world, decision: { type: 'set_color', color: 'violeta' } });
world = r.world;
r = await call('diagnosis', { world });
show('Diagnóstico', r);
world = r.world;
console.log('  preguntas:', r.data.questions.map((q: { id: string; text: string }) => `${q.id}: ${q.text}`));

r = await call('plan', {
  world,
  answers: [
    { questionId: 'q_mono', answer: 'Sí, categoría D' },
    { questionId: 'q_rent', answer: 'Sí, es el alquiler' },
    { questionId: 'q_need', answer: '$ 930.000' },
    { questionId: 'q_goals', answer: 'Terminar la notebook y viajar a Floripa en enero' },
  ],
});
show('Plan', r);
world = r.world;
console.log('  salud:', r.data.health.label, '· sueldo', r.data.plan.salaryUsd, '· elegidos', r.data.plan.selectedIds.join(', '));

r = await call('decide', { world, decision: { type: 'activate_plan', selectedIds: world.plan.selectedIds } });
show('Activar plan', r);
world = r.world;

r = await call('event', { world, event: { type: 'income', amountUsd: 1500, payer: 'Acme Inc.' } });
show('Cobro USD 1.500', r);
world = r.world;

const pending = world.operations.filter((o: { status: string }) => o.status === 'pending');
for (const op of pending) {
  r = await call('decide', { world, decision: { type: 'approve', operationId: op.id } });
  show(`Aprobar ${op.id}`, r);
  world = r.world;
}

r = await call('chat', { world, message: 'Quiero comprarme una licuadora, ¿dónde está más barata?' });
show('Licuadora', r);
world = r.world;

r = await call('event', { world, event: { type: 'subscriptions_due' } });
show('Suscripciones del mes', r);
world = r.world;

r = await call('chat', { world, message: 'Ya no uso Duolingo Super' });
show('Ya no uso una suscripción', r);
world = r.world;

r = await call('event', { world, event: { type: 'monotributo_due' } });
show('Vence el monotributo', r);
world = r.world;

r = await call('event', { world, event: { type: 'weekly_review' } });
show('Resumen del domingo', r);
world = r.world;

r = await call('event', { world, event: { type: 'bill_increase', billId: 'bill_internet', newAmountArs: 37800 } });
show('Sube internet', r);
world = r.world;

// «Que Beli lo arme» desde Finanzas: inversión automática que se aprueba una vez y después corre sola.
r = await call('chat', { world, message: '¿Me armás una compra de Bitcoin de USD 30 por mes?' });
show('Que Beli lo arme (inversión)', r);
world = r.world;
const invest = world.operations.find((o: { status: string; payload: { kind: string } }) => o.status === 'pending' && o.payload.kind === 'invest_setup');
if (invest) {
  r = await call('decide', { world, decision: { type: 'approve', operationId: invest.id } });
  show('Aprobar la inversión', r);
  world = r.world;
  r = await call('chat', { world, message: 'Sí, cargá la Beli Card' });
  show('Que salga de la Beli Card', r);
  world = r.world;
  r = await call('event', { world, event: { type: 'month_start' } });
  show('Arranca el mes (compra sola)', r);
  world = r.world;
  console.log('  Inversiones:', world.investRules.map((x: { assetName: string; amountUsd: number; boughtCount: number }) => `${x.assetName} USD ${x.amountUsd}/mes · ${x.boughtCount} compras`).join(' | '), '· tenencias:', world.holdings);
}

// Meta compartida entre países: las Belis de Anto, Lu (Brasil) y Cami (Colombia) negocian.
r = await call('chat', { world, message: 'Organizá Floripa con Lu y Cami' });
show('Meta compartida: negociación entre Belis', r);
world = r.world;
for (const m of (r.reply.cards.find((c: { type: string }) => c.type === 'shared_goal') as { goal: { log: { from: string; text: string }[] } } | undefined)?.goal.log ?? []) console.log(`  💬 ${m.from}: ${m.text}`);
const shared = world.sharedGoals.find((g: { status: string }) => g.status === 'proposed');
if (shared) {
  r = await call('decide', { world, decision: { type: 'shared_approve', goalId: shared.id } });
  show('Firmar el acuerdo', r);
  world = r.world;
  r = await call('event', { world, event: { type: 'month_start' } });
  show('Mes nuevo (aporte al pozo)', r);
  world = r.world;
  r = await call('event', { world, event: { type: 'shared_trip_settle' } });
  show('Volvieron de Floripa', r);
  world = r.world;
  for (const l of world.sharedGoals.at(-1).settlement.lines) console.log(`  · ${l}`);
}

// Belo Air: dividir un ticket con una indicación.
{
  const { split } = await call('ticket', { world, instruction: 'Yo pedí la milanesa, Lu la hamburguesa y Cami la ensalada. Lo demás, entre las tres.' });
  console.log(`\n── Dividir ticket por Air [${split.engine}] ──`);
  for (const p of split.parts) console.log(`  ${p.flag} ${p.name}: $ ${p.amountArs} (${p.local.currency} ${p.local.amount}) · ${p.items.join(', ')}`);
  for (const n of split.notes) console.log(`  ! ${n}`);
  const sum = split.parts.reduce((a: number, p: { amountArs: number }) => a + p.amountArs, 0);
  if (Math.abs(sum - split.ticket.totalArs) > 3) throw new Error(`La división no suma el total: ${sum} vs ${split.ticket.totalArs}`);
}

// Belo Air: vaquita, préstamo con cuotas y devolución automática.
{
  const pool = (await call('air', { world, instruction: 'Cobrales 15 lucas a cada una para el asado del sábado' })).plan;
  console.log(`\n── Air · vaquita [${pool.engine}] ──\n  ${pool.kind} ${pool.purpose ?? ''} ${pool.currency ?? ''} ${pool.perPerson ?? ''} · ${(pool.parts ?? []).map((p: { name: string; local: { currency: string; amount: number } }) => `${p.name} ${p.local.currency} ${p.local.amount}`).join(' | ')}`);
  if (pool.kind !== 'pool' || pool.perPerson !== 15000) throw new Error(`Vaquita mal entendida: ${JSON.stringify(pool).slice(0, 200)}`);
  const loan = (await call('air', { world, instruction: 'Le presto 10 dólares a Cami y me los devuelve en 2 cuotas' })).plan;
  console.log(`── Air · préstamo [${loan.engine}] ──\n  ${loan.kind} ${loan.to?.name} ${loan.currency} ${loan.amount} · ${(loan.installments ?? []).map((i: { month: string; amount: number }) => `${i.month}: ${i.amount}`).join(', ')} · alcanza: ${loan.canAfford}`);
  if (loan.kind !== 'loan' || loan.amount !== 10 || loan.currency !== 'USD') throw new Error(`Préstamo mal entendido: ${JSON.stringify(loan).slice(0, 200)}`);
  if (loan.canAfford) {
    r = await call('decide', { world, decision: { type: 'air_loan', memberId: loan.to.memberId, currency: loan.currency, amount: loan.amount, installments: loan.installments.length, purpose: loan.purpose } });
    show('Aprobar el préstamo', r);
    world = r.world;
    r = await call('event', { world, event: { type: 'month_start' } });
    show('Mes nuevo (vuelve la cuota)', r);
    world = r.world;
  }
  const unclear = (await call('air', { world, instruction: 'Pedime un Uber' })).plan;
  console.log(`── Air · pedido raro [${unclear.engine}] ──\n  ${unclear.kind}: ${unclear.question}`);
}

console.log('\nSaldos:', world.balances, '· apartados:', world.pockets.map((p: { name: string; balanceUsd: number; status: string }) => `${p.name} ${p.balanceUsd} (${p.status})`).join(' | '));
console.log(`Total: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
