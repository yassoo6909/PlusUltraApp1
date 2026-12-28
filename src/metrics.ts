import type { Routine } from './trainingPlan';
import type { WeightUnit, WorkoutSession } from './context/AppContext';

export const num = (input: string) => Number(input.trim().replace(',', '.'));
export const pretty = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
export const count = (n: number, noun: string) => n + ' ' + noun + (n > 1 ? 's' : '');
export const weight = (kg: number, unit: WeightUnit) => (unit === 'kg' ? kg : kg * 2.20462262);
export const load = (kg: number, unit: WeightUnit) => pretty(weight(kg, unit)) + ' ' + unit;
export function tonnage(kg: number, unit: WeightUnit) {
  if (unit === 'lb') return load(kg, unit);
  if (kg > 0 && kg < 1) return '< 0,001 T';
  return (kg / 1000).toLocaleString('fr-FR', {
    maximumFractionDigits: kg < 1000 ? 3 : kg < 10000 ? 2 : 1,
  }) + ' T';
}
// Values remain in kg in programs and history, including when display units change.
export const displayWeight = (value: string, unit: WeightUnit) =>
  !value || unit === 'kg'
    ? value.replace('.', ',')
    : String(Math.round(weight(num(value), unit) * 10) / 10).replace('.', ',');
export const storeWeight = (value: string, unit: WeightUnit) =>
  !value || unit === 'kg' ? value : String(num(value) / 2.20462262);
export function dayInfo(day: Routine) {
  const n = day.exercises.reduce((total, e) => total + e.targetSets.length, 0);
  const optional = day.exercises.filter((e) => e.optionalFourth && e.targetSets.length === 3).length;
  return (
    count(day.exercises.length, 'exercice') +
    ' · ' +
    (optional ? n + '–' + (n + optional) + ' séries' : count(n, 'série'))
  );
}
export const dateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
export const sameDate = (iso: string, date: Date) =>
  new Date(iso).toDateString() === date.toDateString();
export function recent(sessions: WorkoutSession[], days: number) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - days + 1);
  return sessions.filter((item) => new Date(item.date) >= since);
}
export const total = (list: WorkoutSession[]) => list.reduce((n, x) => n + x.totalTonnage, 0);
export function rpeTrend(list: WorkoutSession[]) {
  const values = list.flatMap((item) => (item.averageRpe == null ? [] : [item.averageRpe])).slice(0, 6);
  if (values.length < 2) return 'Deux séances avec RPE nécessaires';
  const half = Math.ceil(values.length / 2);
  const mean = (a: number[]) => a.reduce((n, v) => n + v, 0) / a.length;
  const delta = Math.round((mean(values.slice(0, half)) - mean(values.slice(half))) * 10) / 10;
  return Math.abs(delta) < 0.2
    ? 'Effort stable'
    : (delta > 0 ? 'Effort en hausse (+' : 'Effort en baisse (') + pretty(delta) + ')';
}
