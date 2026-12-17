import type { Plan } from './types';

export const todayISO = () => new Date().toISOString().slice(0, 10);

export function daysUntil(date: string | null): number | null {
  if (!date) return null;
  const ms = new Date(date + 'T00:00:00').getTime() - new Date(todayISO() + 'T00:00:00').getTime();
  return Math.round(ms / 86400000);
}

export function formatRange(p: Pick<Plan, 'start_date' | 'end_date'>) {
  const f = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  if (p.start_date && p.end_date) return `${f(p.start_date)} – ${f(p.end_date)}`;
  if (p.start_date) return f(p.start_date);
  return 'Someday';
}
