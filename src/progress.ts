import type { ExerciseTemplate, CompletedExercise, WorkoutSession } from './context/AppContext';
import { num, recent } from './metrics';
import { groups, findMovement } from './exerciseLibrary';

export type Measure = {
  date: string;
  kg?: number;
  waist?: number;
  arm?: number;
  chest?: number;
  photo?: string;
};
export type Pain = { date: string; exercise: string; area: string; score: number; note: string };
export type Journal = { measures: Measure[]; pains: Pain[]; goal?: number };
export const dayKey = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
export function averageWeek(data: Measure[], today = new Date()) {
  const start = new Date(today);
  start.setDate(start.getDate() - 6);
  const values = data
    .filter((v) => v.date >= dayKey(start) && v.date <= dayKey(today) && v.kg)
    .map((v) => v.kg!);
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined;
}
export function groupFor(group: string) {
  if (/delto|coiffe/i.test(group)) return 'Épaules';
  if (/trapèze|dorsaux/i.test(group)) return 'Dos';
  if (/ischio|quadri|mollet|jambe/i.test(group)) return 'Jambes';
  if (/gainage|core|abdo/i.test(group)) return 'Abdos';
  return groups.find((g) => group.toLowerCase().includes(g.toLowerCase())) ?? 'Autres';
}
export function weeklyVolume(history: WorkoutSession[]) {
  const result: Record<string, number> = {};
  for (const session of recent(history, 7))
    for (const ex of session.exercises) {
      const group = groupFor(ex.muscleGroup || findMovement(ex.name)?.muscleGroup || '');
      result[group] = (result[group] ?? 0) + ex.validatedSets;
    }
  return result;
}
const key = (x: Pick<CompletedExercise, 'name' | 'grip'>) =>
  JSON.stringify([x.name.trim().toLowerCase(), x.grip ?? '']);
type Best = {
  name: string;
  grip?: string;
  kg: number;
  reps: number;
  byLoad: Map<number, number>;
  date: string;
};
export function records(history: WorkoutSession[]) {
  const best = new Map<string, Best>();
  const wins = new Map<string, string[]>();
  for (const session of [...history].reverse()) {
    const changes = new Set<string>();
    const baseline = new Map<string, Best | undefined>();
    for (const ex of session.exercises) {
      if (ex.hold || !ex.validatedSets) continue;
      const id = key(ex);
      // Compare only with earlier sessions, even when today's exercise occurs twice.
      if (!baseline.has(id)) {
        const previous = best.get(id);
        baseline.set(id, previous && { ...previous, byLoad: new Map(previous.byLoad) });
      }
      const reference = baseline.get(id);
      for (const set of ex.sets ?? []) {
        const kg = Math.round(num(set.weight) * 100) / 100,
          reps = num(set.reps);
        if (!Number.isFinite(kg) || kg < 0 || !Number.isInteger(reps) || reps < 1) continue;
        const prev = best.get(id);
        const priorReps = prev?.byLoad.get(kg);
        const title = [ex.name, ex.grip].filter(Boolean).join(' · ');
        if (reference) {
          if (kg > reference.kg) changes.add(title + ' · charge');
          if (reps > (reference.byLoad.get(kg) ?? Infinity))
            changes.add(title + ' · répétitions à charge égale');
        }
        const byLoad = prev?.byLoad ?? new Map<number, number>();
        byLoad.set(kg, Math.max(reps, priorReps ?? 0));
        if (!prev || kg > prev.kg || (kg === prev.kg && reps > prev.reps))
          best.set(id, { name: ex.name, grip: ex.grip, kg, reps, date: session.date, byLoad });
      }
    }
    if (changes.size) wins.set(session.id, [...changes]);
  }
  return { best: [...best.values()], wins };
}
export function suggestion(template: ExerciseTemplate, history: WorkoutSession[], pain: boolean) {
  if (!template || template.hold || pain || !template.targetSets.length) return;
  const prior = history
    .flatMap((h) => h.exercises)
    .find((e) => key(e) === key(template) && e.validatedSets > 0);
  if (!prior) return;
  const sets = prior.sets;
  if (!sets?.length || sets.length < Math.max(prior.totalSets, template.targetSets.length)) return;
  const kg = num(sets[0].weight);
  if (!Number.isFinite(kg) || kg <= 0 || sets.some((s) => num(s.weight) !== kg || !(num(s.reps) > 0)))
    return;
  const high = template.goal?.match(/^(\d+)(?:[–-](\d+))?/);
  const ready = sets.every((s, i) => {
    const goal = high ? Number(high[2] ?? high[1]) : num(template.targetSets[i]?.reps ?? '');
    return goal > 0 && num(s.reps) >= goal && !!s.rpe && num(s.rpe) > 0 && num(s.rpe) <= 8;
  });
  const step = kg < 20 ? 0.5 : kg < 50 ? 1 : 2.5;
  return { kg: ready ? Math.round((kg + step) * 100) / 100 : kg, ready };
}
