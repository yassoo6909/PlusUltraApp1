import type { WorkoutSession } from './context/AppContext';
import { findMovement, type Movement } from './exerciseLibrary';
import { num, recent } from './metrics';
import {
  beltThresholds,
  supportsBelt,
  byReps,
  perHand,
  standards,
  type ReferenceGroup,
  type StandardId,
} from './standards';

export const tiers = ['Débutant', 'Novice', 'Intermédiaire', 'Avancé', 'Élite'];
export const minMovements = 3;
export const windowDays = 90;

export function comparisonHint(name: string) {
  const id = findMovement(name)?.standard;
  if (!id) return;
  if (supportsBelt(id))
    return 'Niveau · Saisis uniquement le lest ajouté. Sans lest, laisse la charge vide.';
  if (byReps(id)) return 'Niveau · Sans lest, laisse la charge vide ou à zéro.';
  if (perHand(id)) return 'Niveau · Note le poids d’un seul haltère.';
  return 'Niveau · Note la charge totale, barre comprise si utilisée.';
}

export type Comparison = {
  id: StandardId;
  name: Movement['name'];
  best: number;
  mode: 'reps' | 'weight' | 'belt';
  reps: number;
  load: number;
  reference: number;
  tier: number;
};

export function strengthReport(history: WorkoutSession[], group?: ReferenceGroup, kg?: number) {
  const bestByMovement = new Map<StandardId, Comparison>();
  if (group && kg && Number.isFinite(kg) && kg > 0) {
    for (const session of recent(history, windowDays)) {
      for (const exercise of session.exercises) {
        const movement = findMovement(exercise.name);
        const id = movement?.standard;
        if (!movement || !id || exercise.hold || !exercise.validatedSets) continue;

        for (const set of exercise.sets ?? []) {
          const reps = num(set.reps);
          const load = num(set.weight);
          if (!Number.isInteger(reps) || reps <= 0 || !Number.isFinite(load) || load < 0) continue;
          const belt = supportsBelt(id) && load > 0;
          const unweighted = byReps(id) && load === 0;
          if (!unweighted && (load === 0 || reps > 10 || id === 'push-ups')) continue;
          const limits = belt
            ? beltThresholds(id, group, kg)
            : standards[id][group].map((k) => (unweighted ? k : k * kg));
          if (!limits) continue;
          // With a belt, lift the full system mass, then compare only the estimated additional kg.
          const mass = belt ? kg : 0;
          const best = unweighted ? reps : reps === 1 ? load : (load + mass) * (1 + reps / 30) - mass;
          const mode = belt ? 'belt' : unweighted ? 'reps' : 'weight';
          const tier = limits.filter((k) => best + 1e-8 >= k).length;
          const prior = bestByMovement.get(id);
          // Count weighted and unweighted variants only once. Prefer the newer set for a cross-mode tie.
          if (
            prior &&
            (tier < prior.tier || (tier === prior.tier && (mode !== prior.mode || best <= prior.best)))
          )
            continue;
          bestByMovement.set(id, {
            id,
            name: movement.name,
            best,
            tier,
            reference: limits[1],
            mode,
            reps,
            load,
          });
        }
      }
    }
  }
  const results = [...bestByMovement.values()];
  const ranks = results.map((x) => x.tier).sort((a, b) => a - b);
  const half = ranks.length / 2;
  const level =
    ranks.length >= minMovements
      ? tiers[Math.floor((ranks[Math.ceil(half) - 1] + ranks[Math.floor(half)]) / 2)]
      : undefined;
  return { results, level };
}
