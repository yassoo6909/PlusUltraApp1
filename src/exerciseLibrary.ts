import type { ExerciseTemplate } from './context/AppContext';
import type { StandardId } from './standards';

export const groups = [
  'Pectoraux',
  'Dos',
  'Épaules',
  'Biceps',
  'Triceps',
  'Jambes',
  'Fessiers',
  'Abdos',
] as const;
type Group = (typeof groups)[number];
type Equipment =
  | 'Haltères'
  | 'Barre'
  | 'Machine'
  | 'Poulie'
  | 'Poids du corps'
  | 'Élastique'
  | 'Kettlebell';

export type Movement = {
  name: string;
  muscleGroup: Group;
  equipment: Equipment;
  standard?: StandardId;
  aliases?: string[];
  hold?: boolean;
};

function group(
  muscleGroup: Group,
  equipment: Equipment,
  ...entries: (string | Omit<Movement, 'muscleGroup' | 'equipment'>)[]
): Movement[] {
  return entries.map((item) => ({
    muscleGroup,
    equipment,
    ...(typeof item === 'string' ? { name: item } : item),
  }));
}

export const library: Movement[] = [
  ...group(
    'Pectoraux',
    'Haltères',
    {
      name: 'Développé couché aux haltères',
      standard: 'dumbbell-bench-press',
      aliases: ['Développé couché haltères', 'DC haltères'],
    },
    {
      name: 'Développé incliné haltères',
      standard: 'incline-dumbbell-bench-press',
      aliases: ['Développé incliné aux haltères'],
    },
    'Développé décliné haltères',
    'Écartés haltères',
    'Écartés inclinés',
    'Pull-over haltère'
  ),
  ...group('Pectoraux', 'Machine', 'Développé convergent', 'Pec Deck', 'Développé incliné convergent'),
  ...group('Pectoraux', 'Poulie', 'Écartés à la poulie vis-à-vis', 'Écartés à la poulie basse'),
  ...group(
    'Pectoraux',
    'Poids du corps',
    { name: 'Pompes', standard: 'push-ups' },
    'Pompes déclinées',
    'Pompes inclinées'
  ),
  ...group(
    'Pectoraux',
    'Barre',
    {
      name: 'Développé couché barre',
      standard: 'bench-press',
      aliases: ['Développé couché à la barre', 'Bench press'],
    },
    'Développé incliné barre'
  ),
  ...group(
    'Dos',
    'Poids du corps',
    {
      name: 'Tractions pronation',
      standard: 'pull-ups',
      aliases: ['Tractions', 'Tractions en pronation', 'Pull ups'],
    },
    'Tractions supination',
    'Tractions prise neutre',
    'Rowing inversé',
    'Extensions lombaires'
  ),
  ...group(
    'Dos',
    'Haltères',
    {
      name: 'Rowing haltère unilatéral',
      standard: 'dumbbell-row',
      aliases: ['Rowing haltère', 'Rowing à un bras'],
    },
    'Rowing haltères sur banc incliné'
  ),
  ...group(
    'Dos',
    'Barre',
    {
      name: 'Soulevé de terre',
      standard: 'deadlift',
      aliases: ['Soulevé de terre classique', 'Deadlift'],
    },
    {
      name: 'Rowing barre buste penché',
      standard: 'bent-over-row',
      aliases: ['Rowing barre', 'Rowing buste penché à la barre'],
    },
    'Rowing T-Bar',
    'Rowing Pendlay'
  ),
  ...group(
    'Dos',
    'Machine',
    'Tirage vertical machine convergente',
    'Rowing horizontal machine convergente',
    'Tractions assistées'
  ),
  ...group(
    'Dos',
    'Poulie',
    {
      name: 'Tirage vertical à la poulie',
      standard: 'lat-pulldown',
      aliases: ['Tirage vertical poulie haute', 'Lat pulldown'],
    },
    {
      name: 'Rowing assis à la poulie',
      standard: 'seated-cable-row',
      aliases: ['Tirage horizontal à la poulie', 'Rowing poulie basse'],
    },
    'Tirage vertical prise neutre',
    'Pullover poulie haute',
    'Tirage unilatéral à la poulie'
  ),
  ...group('Dos', 'Élastique', 'Tirage horizontal à l’élastique'),
  ...group(
    'Épaules',
    'Haltères',
    {
      name: 'Développé militaire haltères',
      standard: 'seated-dumbbell-shoulder-press',
      aliases: ['Développé assis haltères', 'Développé épaules assis aux haltères'],
    },
    'Développé Arnold',
    'Élévations latérales haltères',
    'Élévations frontales',
    'Oiseau haltères',
    'Shrugs haltères'
  ),
  ...group('Épaules', 'Poulie', 'Élévations latérales à la poulie', 'Face pull', 'Oiseau à la poulie'),
  ...group(
    'Épaules',
    'Barre',
    {
      name: 'Développé militaire barre',
      standard: 'shoulder-press',
      aliases: ['Développé militaire à la barre', 'Overhead press'],
    },
    'Shrugs barre',
    'Rowing menton'
  ),
  ...group(
    'Épaules',
    'Machine',
    'Reverse Pec Deck',
    'Développé épaules à la machine',
    'Élévations latérales machine'
  ),
  ...group(
    'Épaules',
    'Poids du corps',
    'Pike push-ups',
    'Y-T-W au sol',
    'Prone angels',
    'Shrugs en appui'
  ),
  ...group(
    'Épaules',
    'Élastique',
    'Élévations latérales à l’élastique',
    'Rotations externes',
    'Band pull-apart'
  ),
  ...group(
    'Biceps',
    'Haltères',
    {
      name: 'Curl incliné haltères',
      standard: 'incline-dumbbell-curl',
      aliases: ['Curl incliné aux haltères'],
    },
    { name: 'Curl haltères', standard: 'dumbbell-curl', aliases: ['Curl aux haltères'] },
    'Curl marteau',
    'Curl concentré',
    'Curl au pupitre',
    'Curl inversé haltères'
  ),
  ...group(
    'Biceps',
    'Barre',
    { name: 'Curl barre', standard: 'barbell-curl', aliases: ['Curl à la barre', 'Curl barre droite'] },
    'Curl barre EZ',
    'Curl inversé barre'
  ),
  ...group('Biceps', 'Poulie', 'Curl à la poulie basse', 'Curl marteau à la corde', 'Curl bayésien'),
  ...group('Biceps', 'Machine', 'Curl pupitre machine'),
  ...group(
    'Triceps',
    'Poulie',
    {
      name: 'Extension triceps à la poulie',
      standard: 'tricep-pushdown',
      aliases: ['Extension triceps poulie barre', 'Pushdown barre'],
    },
    'Extension triceps à la corde',
    'Extension triceps au-dessus de la tête',
    'Extension triceps unilatérale'
  ),
  ...group(
    'Triceps',
    'Poids du corps',
    { name: 'Dips', standard: 'dips', aliases: ['Dips aux barres parallèles'] },
    'Pompes diamant',
    'Dips sur banc'
  ),
  ...group('Triceps', 'Haltères', 'Kickback triceps', 'Extension nuque haltère'),
  ...group('Triceps', 'Barre', 'Barre au front', 'Développé couché prise serrée'),
  ...group(
    'Jambes',
    'Barre',
    { name: 'Squat barre', standard: 'squat', aliases: ['Squat', 'Back squat', 'Squat à la barre'] },
    {
      name: 'Soulevé de terre roumain',
      standard: 'romanian-deadlift',
      aliases: ['Soulevé de terre roumain barre', 'RDL barre'],
    },
    'Front squat',
    'Fentes arrière barre',
    'Mollets debout à la barre'
  ),
  ...group(
    'Jambes',
    'Machine',
    'Presse à cuisses',
    'Hack squat',
    { name: 'Leg extension', standard: 'leg-extension', aliases: ['Extension de jambes à la machine'] },
    'Leg curl assis',
    'Leg curl allongé',
    'Mollets debout',
    'Mollets assis',
    'Adducteurs à la machine'
  ),
  ...group(
    'Jambes',
    'Haltères',
    'Goblet squat',
    'Fentes bulgares',
    'Fentes marchées',
    'Soulevé de terre roumain haltères',
    'Step-up haltères'
  ),
  ...group(
    'Jambes',
    'Poids du corps',
    'Squats bulgares',
    'Squat au poids du corps',
    'Fentes',
    'Nordic curl assisté',
    'Glissades ischios',
    { name: 'Wall sit', hold: true, aliases: ['Chaise au mur'] },
    'Mollets unilatéraux'
  ),
  ...group(
    'Fessiers',
    'Barre',
    { name: 'Hip thrust barre', standard: 'hip-thrust', aliases: ['Hip thrust à la barre'] },
    'Soulevé de terre sumo'
  ),
  ...group('Fessiers', 'Machine', 'Abduction de hanches', 'Hip thrust machine'),
  ...group('Fessiers', 'Poulie', 'Kickback à la poulie', 'Pull-through'),
  ...group(
    'Fessiers',
    'Poids du corps',
    'Glute bridge unilatéral',
    'Hip thrust sur canapé',
    'Pont fessier'
  ),
  ...group('Fessiers', 'Élastique', 'Marche latérale à l’élastique'),
  ...group('Fessiers', 'Kettlebell', 'Kettlebell swing'),
  ...group(
    'Abdos',
    'Poids du corps',
    { name: 'Planche', hold: true, aliases: ['Gainage ventral', 'Gainage'] },
    { name: 'Planche latérale', hold: true, aliases: ['Gainage latéral'] },
    { name: 'Hollow hold', hold: true },
    'Crunch',
    'Crunch inversé',
    'Relevés de jambes suspendu',
    'Relevés de genoux',
    'Dead bug',
    'Mountain climbers',
    'Bird dog'
  ),
  ...group('Abdos', 'Poulie', 'Crunch à la poulie', 'Pallof press'),
  ...group('Abdos', 'Machine', 'Crunch machine'),
  ...group('Abdos', 'Haltères', 'Russian twist'),
];

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

// Strict names for comparisons. Search also supports partial words and equipment.
const byName = new Map<string, Movement>();
for (const m of library) {
  for (const name of [m.name, ...(m.aliases ?? [])]) byName.set(normalize(name), m);
}
export const findMovement = (name: string) => byName.get(normalize(name));

const searchIndex = library.map((m) => ({
  m,
  text: normalize([m.name, m.muscleGroup, m.equipment, m.standard, ...(m.aliases ?? [])].join(' ')),
}));
export function searchLibrary(query: string, filter: string, ratedOnly = false) {
  const words = normalize(query).split(' ');
  return searchIndex
    .filter(
      ({ m, text }) =>
        (filter === 'Tous' || m.muscleGroup === filter) &&
        (!ratedOnly || !!m.standard) &&
        words.every((w) => text.includes(w))
    )
    .map(({ m }) => m);
}

export function asExercise(m: Movement, sets: number): ExerciseTemplate {
  return {
    name: m.name,
    muscleGroup: m.muscleGroup,
    grip:
      m.standard === 'seated-dumbbell-shoulder-press'
        ? 'Assis'
        : m.standard === 'tricep-pushdown'
          ? 'Barre'
          : '',
    hold: m.hold,
    targetSets: Array.from({ length: sets }, () => ({ weight: '', reps: '', rpe: '' })),
  };
}
