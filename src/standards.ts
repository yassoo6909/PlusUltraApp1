// Strength Level, community standards. Per movement: https://strengthlevel.com/strength-standards/{id}/kg
// Novice, intermediate, advanced, elite. Bodyweight multipliers except for unweighted reps.
export const standards = {
  'dumbbell-bench-press': { men: [0.35, 0.5, 0.7, 0.9], women: [0.2, 0.3, 0.45, 0.6] },
  'incline-dumbbell-bench-press': { men: [0.35, 0.5, 0.65, 0.85], women: [0.2, 0.3, 0.45, 0.55] },
  'seated-dumbbell-shoulder-press': { men: [0.3, 0.4, 0.55, 0.7], women: [0.2, 0.25, 0.35, 0.45] },
  'incline-dumbbell-curl': { men: [0.15, 0.25, 0.35, 0.45], women: [0.1, 0.2, 0.25, 0.3] },
  'romanian-deadlift': { men: [1, 1.5, 2, 2.75], women: [0.75, 1, 1.5, 2] },
  'leg-extension': { men: [1, 1.25, 1.75, 2.5], women: [0.5, 1, 1.25, 1.75] },
  squat: { men: [1.25, 1.75, 2.25, 2.75], women: [0.75, 1.25, 1.75, 2.25] },
  deadlift: { men: [1.5, 2, 2.5, 3.25], women: [1, 1.5, 2, 2.5] },
  'bench-press': { men: [1, 1.25, 1.5, 2], women: [0.5, 0.75, 1.1, 1.45] },
  'bent-over-row': { men: [0.75, 1, 1.5, 1.75], women: [0.45, 0.7, 0.95, 1.25] },
  'dumbbell-row': { men: [0.35, 0.55, 0.75, 1], women: [0.25, 0.35, 0.45, 0.6] },
  'barbell-curl': { men: [0.4, 0.6, 0.8, 1.05], women: [0.25, 0.4, 0.55, 0.75] },
  'lat-pulldown': { men: [0.75, 1, 1.5, 1.75], women: [0.5, 0.75, 0.95, 1.25] },
  'dumbbell-curl': { men: [0.15, 0.3, 0.4, 0.55], women: [0.1, 0.2, 0.3, 0.4] },
  'shoulder-press': { men: [0.55, 0.8, 1.05, 1.35], women: [0.35, 0.5, 0.7, 0.95] },
  'hip-thrust': { men: [1.25, 1.75, 2.75, 3.75], women: [1, 1.75, 2.5, 3.25] },
  'seated-cable-row': { men: [0.75, 1, 1.5, 1.75], women: [0.5, 0.75, 1, 1.3] },
  'tricep-pushdown': { men: [0.45, 0.7, 1.05, 1.4], women: [0.25, 0.45, 0.7, 0.95] },
  'pull-ups': { men: [7, 13, 21, 30], women: [1, 6, 12, 19] },
  'push-ups': { men: [19, 39, 62, 87], women: [7, 18, 31, 47] },
  dips: { men: [10, 20, 31, 43], women: [1, 9, 18, 29] },
} as const;
export type StandardId = keyof typeof standards;
export type ReferenceGroup = 'men' | 'women';
export const byReps = (id: StandardId) => id === 'pull-ups' || id === 'push-ups' || id === 'dips';
export const perHand = (id: StandardId) => id.includes('dumbbell');

// Strength Level, "1RM Weight / By Bodyweight" for pull-ups and dips.
// Each row has body mass in kg, then added kg at novice through elite.
const weightedStandards = {
  'pull-ups': {
    men: [
      [50, 7, 22, 39, 56],
      [65, 12, 29, 48, 68],
      [80, 14, 33, 54, 75],
      [100, 15, 36, 59, 82],
      [120, 14, 36, 61, 85],
      [140, 11, 35, 60, 86],
    ],
    women: [
      [40, -5, 6, 17, 30],
      [60, -4, 9, 23, 38],
      [80, -7, 8, 24, 41],
      [100, -12, 5, 22, 40],
      [120, -18, -1, 18, 37],
    ],
  },
  dips: {
    men: [
      [50, 11, 31, 54, 78],
      [65, 20, 43, 69, 96],
      [80, 26, 52, 81, 111],
      [100, 32, 61, 92, 125],
      [120, 35, 66, 100, 135],
      [140, 37, 69, 105, 141],
    ],
    women: [
      [40, -4, 10, 26, 44],
      [60, 0, 17, 37, 58],
      [80, 0, 20, 42, 66],
      [100, -2, 20, 44, 69],
      [120, -7, 17, 43, 70],
    ],
  },
} as const;

export const supportsBelt = (id: StandardId): id is keyof typeof weightedStandards =>
  id === 'pull-ups' || id === 'dips';

export function beltThresholds(id: keyof typeof weightedStandards, group: ReferenceGroup, kg: number) {
  const table = weightedStandards[id][group];
  const upper = table.findIndex((row) => row[0] >= kg);
  if (upper < 0 || kg < table[0][0]) return;
  const hi = table[upper];
  if (hi[0] === kg) return hi.slice(1);
  const lo = table[upper - 1];
  const fraction = (kg - lo[0]) / (hi[0] - lo[0]);
  return [1, 2, 3, 4].map((i) => lo[i] + (hi[i] - lo[i]) * fraction);
}
