/**
 * Plan de base y metas. Lo propone el agente Beli (POST /api/beli/plan) con lo que sabe de la persona,
 * y se activa con una decisión firmada (POST /api/beli/decide { type: 'activate_plan' }).
 */
import { beli, ensureWorld } from '@/state/beli';

import type { PlanProposal } from './types';

export async function getPlanProposal(): Promise<PlanProposal> {
  let w = await ensureWorld();
  if (w.plan.status === 'none') {
    await beli.proposePlan([]);
    w = await ensureWorld();
  }
  return {
    avgIncomeUsd: w.plan.avgIncomeUsd,
    salaryUsd: w.plan.salaryUsd,
    items: w.plan.items.map((i) => ({ id: i.id, kind: i.kind, category: i.category, name: i.name, detail: i.detail, monthlyUsd: i.monthlyUsd, recommended: i.recommended })),
    selectedIds: w.plan.selectedIds,
  };
}

export async function activatePlan(selectedIds: string[]): Promise<{ activeFrom: string }> {
  if (selectedIds.length === 0) throw new Error('empty_plan');
  await beli.decide({ type: 'activate_plan', selectedIds });
  return { activeFrom: 'hoy' };
}
