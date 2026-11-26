/**
 * Plan de base y metas. HOY: simulado. MAÑANA: backend en /api con el agente Beli.
 *
 * Contrato previsto:
 *  GET  /api/plan/proposal → PlanProposal         (agente Beli sobre account.activity)
 *  POST /api/plan/activate { selectedIds } → { activeFrom: string }   (Beli empieza a separar la plata)
 */
import type { PlanProposal } from './types';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getPlanProposal(): Promise<PlanProposal> {
  await wait(400);
  return {
    avgIncomeUsd: 1510,
    salaryUsd: 643,
    items: [
      { id: 'emergencia', kind: 'base', category: 'emergency', name: 'Fondo de emergencia', detail: '3 meses de gastos · USD 1.620', monthlyUsd: 150, recommended: true },
      { id: 'jubilacion', kind: 'base', category: 'retirement', name: 'Jubilación', detail: 'Un 10% de lo que cobrás, para siempre', monthlyUsd: 150, recommended: true },
      { id: 'impuestos', kind: 'base', category: 'taxes', name: 'Impuestos', detail: 'Cuota del monotributo y margen', monthlyUsd: 60, recommended: true },
      { id: 'notebook', kind: 'goal', category: 'laptop', name: 'Notebook nueva', detail: 'USD 1.420 · juntaste USD 1.310', monthlyUsd: 110 },
      { id: 'floripa', kind: 'goal', category: 'trip', name: 'Floripa en enero', detail: 'USD 800 para el 10/1', monthlyUsd: 120 },
      { id: 'curso', kind: 'goal', category: 'course', name: 'Curso de motion', detail: 'USD 400 para marzo', monthlyUsd: 100 },
      { id: 'auto', kind: 'goal', category: 'car', name: 'Auto usado', detail: 'USD 6.000 en 2 años', monthlyUsd: 250 },
    ],
    selectedIds: ['emergencia', 'jubilacion', 'impuestos', 'notebook', 'floripa'],
  };
}

export async function activatePlan(selectedIds: string[]): Promise<{ activeFrom: string }> {
  await wait(600);
  if (selectedIds.length === 0) throw new Error('empty_plan');
  return { activeFrom: '1 de diciembre' };
}
