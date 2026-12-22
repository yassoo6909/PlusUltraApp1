import type { ExerciseTemplate, Program, ProgramDay } from './context/AppContext';

export type TimedBlock = {
  name: string;
  detail: string;
  minutes?: number;
  maxMinutes?: number;
};

export type Routine = {
  exercises: ExerciseTemplate[];
  focus?: string;
  finish?: TimedBlock[];
};

export type Variant = 'gym' | 'home' | 'pullups';

export function routineFor(day: ProgramDay, variant: Variant): Routine {
  if (variant === 'home' && day.home) return day.home;
  if (variant === 'pullups') {
    return { ...day, exercises: day.exercises.map((ex) => ex.alternative ?? ex) };
  }
  return day;
}

export function target(ex: ExerciseTemplate) {
  const size = ex.targetSets.length;
  const sets = ex.optionalFourth && size === 3 ? '3–4' : String(size);
  return ex.goal ? sets + ' × ' + ex.goal : size + (size > 1 ? ' séries' : ' série');
}

export function restLabel(ex: ExerciseTemplate) {
  if (!ex.restSeconds) return '';
  const from = ex.restSeconds;
  const to = ex.maxRestSeconds;
  const minutes = from >= 120 && from % 60 === 0 && (!to || to % 60 === 0);
  const divisor = minutes ? 60 : 1;
  return from / divisor + (to ? '–' + to / divisor : '') + (minutes ? ' min' : ' s');
}

export function durationLabel(block: TimedBlock) {
  if (!block.minutes) return 'Durée libre';
  return block.minutes + (block.maxMinutes ? '–' + block.maxMinutes : '') + ' min';
}

function lift(
  name: string,
  muscleGroup: string,
  sets: number,
  goal: string,
  rest?: number | [number, number],
  grip = ''
): ExerciseTemplate {
  return {
    name,
    muscleGroup,
    goal,
    grip,
    restSeconds: Array.isArray(rest) ? rest[0] : rest,
    maxRestSeconds: Array.isArray(rest) ? rest[1] : undefined,
    targetSets: Array.from({ length: sets }, () => ({ weight: '', reps: '', rpe: '' })),
  };
}

const walk: TimedBlock = {
  name: 'Marche inclinée',
  detail: 'Pente 8–10 % · 4,5–5 km/h · RPE 5–7',
  minutes: 20,
};

function trainingDay(
  n: number,
  label: string,
  exercises: ExerciseTemplate[],
  warmup = '',
  options: Partial<ProgramDay> = {}
): ProgramDay {
  return {
    id: 'seche-j' + n,
    label,
    exercises,
    isRestDay: false,
    warmup: { name: 'Échauffement', minutes: 8, maxMinutes: 10, detail: warmup },
    finish: [walk],
    ...options,
  };
}

export const progressiveCut: Program = {
  id: 'seche-progressive-6-1-v1',
  name: 'Sèche progressive',
  guidance: 'Mouvements lourds · RIR 1–3. Isolation · tempo contrôlé.',
  days: [
    trainingDay(
      1,
      'Pectoraux + Triceps',
      [
        lift(
          'Développé couché aux haltères',
          'Pectoraux',
          4,
          '6–8',
          [120, 180],
          'Trajectoire naturelle'
        ),
        lift('Développé incliné haltères', 'Pectoraux', 3, '8–10', 120),
        lift('Écartés haltères ou Pec Deck', 'Pectoraux', 3, '12–15', 90),
        lift('Machine convergente ou pompes', 'Pectoraux', 3, '10–15', 90),
        lift('Extension triceps à la poulie', 'Triceps', 3, '8–12', [60, 90], 'Barre'),
        lift('Extension triceps à la corde', 'Triceps', 3, '12–15', 60),
      ],
      'Mobilité des épaules'
    ),
    trainingDay(
      2,
      'Dos + Biceps',
      [
        lift('Tractions pronation', 'Dos', 4, '6–8', [120, 180], 'Lestées ou au poids du corps'),
        lift('Rowing T-Bar ou barre buste penché', 'Dos', 4, '6–8', 120),
        lift('Tirage vertical machine convergente', 'Dos', 3, '8–12', 90, 'Bilatéral simultané'),
        lift('Rowing horizontal machine convergente', 'Dos', 3, '10–12', 90, 'Appui sternal'),
        lift('Pullover poulie haute', 'Dos', 3, '12–15', [60, 90], 'Corde'),
        lift('Curl incliné haltères', 'Biceps', 4, '8–10', 90, 'Banc à 45–60° · longue portion'),
        lift('Curl marteau ou pupitre', 'Biceps', 3, '10–12', 60, 'Prise neutre pour le marteau'),
      ],
      'Mobilité des épaules et du haut du dos',
      { focus: 'Épaisseur du dos et bras' }
    ),
    trainingDay(
      3,
      'Jambes lourdes',
      [
        lift('Presse à cuisses ou squat', 'Quadriceps', 4, '6–8', [120, 180]),
        lift('Soulevé de terre roumain', 'Ischios et fessiers', 3, '8–10', 120),
        lift('Fentes bulgares ou marchées', 'Jambes', 3, '10–12 / jambe', 90),
        lift('Leg curl', 'Ischios', 3, '10–15', [60, 90]),
        lift('Leg extension', 'Quadriceps', 3, '12–15', [60, 90]),
        lift('Mollets machine', 'Mollets', 4, '12–20', 60),
      ],
      '',
      {
        skippable: true,
        home: {
          focus: 'Poids du corps',
          exercises: [
            lift('Squats bulgares', 'Jambes', 4, '10–15 / jambe'),
            lift('Glute bridge unilatéral ou hip thrust sur canapé', 'Fessiers', 4, '12–20 / jambe'),
            {
              ...lift('Nordic curl assisté ou glissades ischios', 'Ischios', 3, '8–12'),
              optionalFourth: true,
            },
            lift('Fentes', 'Jambes', 3, '12–16 pas'),
            { ...lift('Wall sit', 'Quadriceps', 3, 'RIR 1–2'), hold: true },
            lift('Mollets unilatéraux', 'Mollets', 4, '15–25 / jambe'),
          ],
          finish: [{ name: 'Core facultatif', detail: 'Abdos ou gainage' }, walk],
        },
      }
    ),
    trainingDay(
      4,
      'Épaules + Trapèzes',
      [
        lift('Développé militaire haltères', 'Épaules', 4, '6–8', [120, 180], 'Banc à 75–80°'),
        lift('Élévations latérales haltères', 'Deltoïde latéral', 3, '12–15', [60, 90]),
        lift(
          'Élévations latérales à la poulie',
          'Deltoïde latéral',
          3,
          '15–20 / bras',
          60,
          'Unilatéral'
        ),
        lift('Oiseau ou reverse pec deck', 'Deltoïde postérieur', 3, '12–15', [60, 90]),
        lift('Face pull', 'Épaules', 3, '12–15', 60),
        lift('Shrugs', 'Trapèzes', 3, '10–15', 60, 'Haltères ou trap-bar'),
      ],
      'Mobilité des épaules et coiffe des rotateurs',
      {
        focus: 'Faisceau latéral · sans core en salle',
        home: {
          focus: 'Sans charge lourde',
          exercises: [
            lift('Pike push-ups ou pompes déclinées', 'Épaules', 4, '6–12'),
            lift(
              'Élévations latérales',
              'Deltoïde latéral',
              4,
              '15–25',
              undefined,
              'Tempo ou isométrie'
            ),
            lift('Y-T-W au sol', 'Épaules', 3, '10–15'),
            lift('Prone angels', 'Haut du dos', 3, '12–15'),
            lift('Shrugs statiques ou en appui', 'Trapèzes', 3, '12–20'),
          ],
          finish: [{ name: 'Core', detail: 'Abdos ou gainage', minutes: 8, maxMinutes: 10 }, walk],
        },
      }
    ),
    trainingDay(
      5,
      'Upper · Rappel et volume',
      [
        lift('Développé incliné haltères', 'Pectoraux', 3, '8–10', 120),
        lift('Tirage vertical', 'Dos', 3, '8–10', 120, 'Pronation large ou prise neutre'),
        {
          ...lift('Rowing poulie ou machine', 'Dos', 3, '10–12', 90),
          alternative: lift('Tractions', 'Dos', 3, '6–10', 90),
        },
        lift('Élévations latérales', 'Deltoïde latéral', 3, '12–20', [60, 90]),
        lift('Curl incliné haltères ou curl barre strict', 'Biceps', 3, '10–12', [60, 90]),
        lift('Extension triceps', 'Triceps', 3, '10–12', [60, 90], 'Poulie, barre ou corde'),
      ],
      '',
      { focus: 'Rappel dos et bras' }
    ),
    trainingDay(
      6,
      'Lower léger + Core',
      [
        lift(
          'Leg press léger, hack squat ou goblet squat',
          'Quadriceps',
          3,
          '10–15',
          90,
          'Mouvement contrôlé'
        ),
        lift('Leg curl allongé ou assis', 'Ischios', 3, '12–15', [60, 90]),
        lift('Leg extension', 'Quadriceps', 3, '12–15', [60, 90]),
        { ...lift('Mollets debout ou assis', 'Mollets', 3, '15–20', 60), optionalFourth: true },
      ],
      '',
      { finish: [{ name: 'Core', detail: 'Abdos ou gainage', minutes: 8, maxMinutes: 12 }, walk] }
    ),
    {
      id: 'seche-j7',
      label: 'Repos et récupération',
      isRestDay: true,
      exercises: [],
      focus: 'Pas d’entraînement · activité quotidienne normale.',
    },
  ],
};
