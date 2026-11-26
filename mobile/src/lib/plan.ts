import type { PlanProposal } from '@/data/types';

import { formatNumber } from './format';

export type PlanHealth = {
  level: 'ok' | 'warn' | 'risk';
  label: string;
  message: string;
  /** Margen mensual que queda para el colchón, en dólares (negativo si no alcanza). */
  cushionUsd: number;
  /** Cuánto llenar la barra de salud, de 6 a 100. */
  meterPct: number;
};

const usd = (n: number) => `USD ${formatNumber(n, 0)}`;

/** Lo que separa el plan por mes con lo que está prendido. */
export function planMonthlyUsd(plan: PlanProposal, selected: Set<string>) {
  return plan.items.filter((i) => selected.has(i.id)).reduce((sum, i) => sum + i.monthlyUsd, 0);
}

/** Salud del plan: cuánto margen queda después del sueldo propio y de lo que se separa. Mismas reglas que el prototipo v3. */
export function planHealth(plan: PlanProposal, selected: Set<string>): PlanHealth {
  const cushionUsd = plan.avgIncomeUsd - plan.salaryUsd - planMonthlyUsd(plan, selected);
  const meterPct = Math.max(6, Math.min(100, Math.round((cushionUsd + 200) / 6)));
  if (cushionUsd >= 220) {
    return { level: 'ok', label: 'Sano', message: `Te quedan ${usd(cushionUsd)} por mes para tu colchón. Vas muy bien.`, cushionUsd, meterPct };
  }
  if (cushionUsd >= 80) {
    return { level: 'warn', label: 'Exigente', message: `Te quedan ${usd(cushionUsd)} para el colchón. Un mes flojo te deja sin margen. ¿Estiramos alguna fecha?`, cushionUsd, meterPct };
  }
  return { level: 'risk', label: 'No alcanza', message: `Te faltan ${usd(Math.abs(cushionUsd))} por mes. Te propongo pasar el auto a 3 años o pausar el curso.`, cushionUsd, meterPct };
}
