import type { Journal } from '../progress';

import React, { createContext, useContext, useReducer, useEffect, useState, ReactNode } from 'react';
import {
  progressiveCut,
  routineFor,
  type Routine,
  type TimedBlock,
  type Variant,
} from '../trainingPlan';
import type { ReferenceGroup } from '../standards';
import { appleHealth } from '../appleHealth';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type SetItem = {
  id: number;
  previous: string;
  weight: string;
  reps: string;
  rpe: string;
  validated: boolean;
};

export type CurrentExercise = {
  hold?: boolean;
  restSeconds?: number;
  name: string;
  muscleGroup: string;
  grip: string;
  sets: SetItem[];
};

export type ExerciseTemplate = {
  goal?: string;
  restSeconds?: number;
  maxRestSeconds?: number;
  optionalFourth?: boolean;
  hold?: boolean;
  alternative?: ExerciseTemplate;
  name: string;
  muscleGroup: string;
  grip: string;
  targetSets: { ordinal?: number; weight: string; reps: string; rpe: string }[];
};

export type ProgramDay = Routine & {
  warmup?: TimedBlock;
  home?: Routine;
  skippable?: boolean;
  id: string;
  label: string;
  isRestDay: boolean;
};

export type Program = {
  guidance?: string;
  id: string;
  name: string;
  days: ProgramDay[];
};

export type CompletedExercise = {
  hold?: boolean;
  sets?: ExerciseTemplate['targetSets'];
  grip?: string;
  name: string;
  muscleGroup: string;
  validatedSets: number;
  totalSets: number;
  tonnage: number;
  averageRpe: number | null;
};

export type BlockResult = { name: string; seconds?: number };
type Phase = 'warmup' | 'sets' | number;
export type BlockTimer = { minutes: number; paused: number; start?: number };
export type WorkoutSession = {
  startedAt?: string;
  healthStatus?: 'pending' | 'failed' | 'saved';
  blocks?: BlockResult[];
  id: string;
  date: string;
  programName: string;
  dayLabel: string;
  exercises: CompletedExercise[];
  totalTonnage: number;
  totalValidatedSets: number;
  averageRpe: number | null;
};

export type RestLogEntry = {
  id: string;
  date: string;
  programName: string | null;
  dayLabel: string | null;
  planned: boolean;
};

export type WeightUnit = 'kg' | 'lb';

export type UserProfile = {
  displayName: string;
  level?: 'Débutant' | 'Intermédiaire' | 'Avancé';
  levelMode?: 'automatic' | 'manual';
  referenceGroup?: ReferenceGroup;
  bodyWeightKg?: number;
  memberSince: string;
  avatarUri: string | null;
};

export type UserPreferences = {
  watchEnabled?: boolean;
  weightUnit: WeightUnit;
  defaultRestSeconds: number;
  defaultEnergyLevel: string;
};

export type HealthSyncSettings = {
  enabled: boolean;
  consentVersion?: number;
  platform: 'apple_health' | 'health_connect' | null;
  lastSyncDate: string | null;
};

type PersistedState = Pick<
  AppState,
  | 'journal'
  | 'cutInstalled'
  | 'programs'
  | 'activeProgramId'
  | 'activeDayId'
  | 'activeExerciseIndex'
  | 'workoutStart'
  | 'workoutExercises'
  | 'sessionExerciseLog'
  | 'currentExercise'
  | 'phase'
  | 'blocks'
  | 'timer'
  | 'variant'
  | 'painArea'
  | 'restStarted'
  | 'resting'
  | 'restDuration'
  | 'cyclePosition'
  | 'energyLevel'
  | 'sessionHistory'
  | 'restLog'
  | 'profile'
  | 'preferences'
  | 'healthSync'
>;

type AppState = {
  journal: Journal;
  cutInstalled: boolean;
  variant: Variant;
  screen: string;
  painArea: string | null;
  pendingDay?: { programId: string; dayId: string; from: string };
  workoutStart?: string;
  phase: Phase;
  blocks: BlockResult[];
  timer?: BlockTimer;
  restStarted?: number;
  resting: boolean;
  restDuration: number;
  energyLevel: string;
  currentExercise: CurrentExercise;
  showStretchReminder: boolean;

  programs: Program[];
  activeProgramId: string | null;
  activeDayId: string | null;
  activeExerciseIndex: number;
  cyclePosition: number;

  sessionHistory: WorkoutSession[];
  sessionExerciseLog: CompletedExercise[];
  workoutExercises: ExerciseTemplate[];
  restLog: RestLogEntry[];

  profile: UserProfile;
  preferences: UserPreferences;
  healthSync: HealthSyncSettings;

  editingProgramId: string | null;
  isHydrated: boolean;
};

type Action =
  | { type: 'JOURNAL'; payload: Partial<Journal> }
  | { type: 'ADJUST_REST'; payload: number }
  | { type: 'REPLACE_EXERCISE'; payload: ExerciseTemplate }
  | { type: 'NAVIGATE'; payload: string }
  | { type: 'SET_PAIN_AREA'; payload: string }
  | { type: 'SET_ENERGY_LEVEL'; payload: string }
  | {
      type: 'UPDATE_SET_FIELD';
      payload: { setId: number; field: 'weight' | 'reps' | 'rpe'; value: string };
    }
  | { type: 'VALIDATE_SET'; payload: number }
  | { type: 'ADD_SET' }
  | { type: 'END_REST' }
  | { type: 'SET_TIMER'; timer: BlockTimer }
  | { type: 'SET_PHASE'; phase: Phase; blocks: BlockResult[] }
  | { type: 'DISMISS_STRETCH_REMINDER' }
  | { type: 'END_WORKOUT'; blocks?: BlockResult[] }
  | { type: 'SAVE_PROGRAM'; payload: Program }
  | { type: 'DELETE_PROGRAM'; payload: string }
  | { type: 'SET_ACTIVE_PROGRAM'; payload: string }
  | { type: 'START_EDIT_PROGRAM'; payload: string }
  | { type: 'STOP_EDIT_PROGRAM' }
  | { type: 'PREPARE'; payload: { programId: string; dayId: string } }
  | {
      type: 'LOAD_WORKOUT_DAY';
      payload: { programId: string; dayId: string; exerciseIndex?: number; variant?: Variant };
    }
  | { type: 'NEXT_EXERCISE_IN_DAY' }
  | { type: 'INSERT_EXERCISES'; payload: ExerciseTemplate[] }
  | { type: 'DELETE_SESSION'; payload: string }
  | { type: 'LOG_PLANNED_REST' }
  | { type: 'LOG_IMPROMPTU_REST' }
  | { type: 'DELETE_REST_LOG'; payload: string }
  | { type: 'ADVANCE_CYCLE' }
  | { type: 'UPDATE_PROFILE'; payload: Partial<UserProfile> }
  | { type: 'UPDATE_PREFERENCES'; payload: Partial<UserPreferences> }
  | { type: 'HEALTH_ENABLE'; enabled: boolean }
  | { type: 'HEALTH_RESULT'; id: string; saved: boolean }
  | { type: 'HEALTH_RETRY' }
  | { type: 'RESET_ALL_DATA' }
  | { type: 'HYDRATE'; payload: Partial<PersistedState> };

const STORAGE_KEY = '@plusultra/persisted_state_v1';

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function buildCurrentExercise(
  template: ExerciseTemplate,
  history: WorkoutSession[] = []
): CurrentExercise {
  const previous = history
    .flatMap((session) => session.exercises)
    .find((ex) => ex.name === template.name && ex.grip === template.grip && ex.sets?.length)?.sets;
  return {
    hold: template.hold,
    restSeconds: template.restSeconds,
    name: template.name,
    muscleGroup: template.muscleGroup,
    grip: template.grip,
    sets: template.targetSets.map((s, i) => ({
      id: i + 1,
      previous: previous?.[i] ? previous[i].weight + ' × ' + previous[i].reps : '—',
      weight: s.weight,
      reps: s.reps,
      rpe: s.rpe,
      validated: false,
    })),
  };
}

function summarizeExercise(exercise: CurrentExercise): CompletedExercise {
  const validatedSets = exercise.sets.filter((s) => s.validated);
  const tonnage = validatedSets.reduce((total, s) => {
    const weight = parseFloat(s.weight.replace(',', '.')) || 0;
    const reps = parseFloat(s.reps.replace(',', '.')) || 0;
    return exercise.hold ? total : total + weight * reps;
  }, 0);

  const rpeValues = validatedSets
    .map((s) => parseFloat(s.rpe.replace(',', '.')))
    .filter((value) => !Number.isNaN(value));
  const averageRpe =
    rpeValues.length > 0
      ? Math.round((rpeValues.reduce((sum, v) => sum + v, 0) / rpeValues.length) * 10) / 10
      : null;

  return {
    hold: exercise.hold,
    name: exercise.name,
    grip: exercise.grip,
    sets: validatedSets.map(({ id, weight, reps, rpe }) => ({ ordinal: id, weight, reps, rpe })),
    muscleGroup: exercise.muscleGroup,
    validatedSets: validatedSets.length,
    totalSets: exercise.sets.length,
    tonnage: Math.round(tonnage * 10) / 10,
    averageRpe,
  };
}

// Install once, including for users whose saved programs predate this cycle.
function installCycle(data: Partial<PersistedState>): Partial<PersistedState> {
  const saved = data.programs ?? [];
  if (data.cutInstalled || saved.some((p) => p.id === progressiveCut.id)) return data;
  const demo =
    saved.length === 1 &&
    saved[0].id === 'default' &&
    saved[0].name === 'Sèche — Push/Pull/Legs' &&
    saved[0].days.length === 2 &&
    saved[0].days[0].id === 'pull-j3' &&
    !data.sessionHistory?.length &&
    !data.restLog?.length &&
    !data.cyclePosition;
  return {
    ...data,
    programs: [progressiveCut, ...saved],
    ...(!saved.length || demo
      ? {
          activeProgramId: progressiveCut.id,
          activeDayId: progressiveCut.days[0].id,
          activeExerciseIndex: 0,
          cyclePosition: 0,
        }
      : {}),
  };
}

const initialState: AppState = {
  journal: { measures: [], pains: [] },
  cutInstalled: true,
  variant: 'gym',
  screen: 'dashboard',
  phase: 'sets',
  blocks: [],
  painArea: null,
  resting: false,
  restDuration: 90,
  energyLevel: 'Élevée',
  currentExercise: buildCurrentExercise(progressiveCut.days[0].exercises[0]),
  showStretchReminder: false,

  programs: [progressiveCut],
  activeProgramId: progressiveCut.id,
  activeDayId: progressiveCut.days[0].id,
  activeExerciseIndex: 0,
  cyclePosition: 0,

  sessionHistory: [],
  workoutExercises: [],
  sessionExerciseLog: [],
  restLog: [],

  profile: {
    displayName: 'Yassine',
    levelMode: 'automatic',
    memberSince: new Date().toISOString(),
    avatarUri: null,
  },
  preferences: {
    weightUnit: 'kg',
    defaultRestSeconds: 90,
    defaultEnergyLevel: 'Élevée',
  },
  healthSync: {
    enabled: false,
    platform: null,
    lastSyncDate: null,
  },

  editingProgramId: null,
  isHydrated: false,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'HYDRATE':
      return {
        ...state,
        ...installCycle(action.payload),
        // A legacy toggle was a placeholder, never authorization to send data.
        healthSync:
          action.payload.healthSync?.consentVersion === 1
            ? action.payload.healthSync
            : initialState.healthSync,
        cutInstalled: true,
        isHydrated: true,
        restDuration: action.payload.restDuration ?? action.payload.preferences?.defaultRestSeconds ?? state.restDuration,
        preferences: { ...state.preferences, ...action.payload.preferences },
      };

    case 'JOURNAL':
      return { ...state, journal: { ...state.journal, ...action.payload } };
    case 'ADJUST_REST':
      return state.resting
        ? { ...state, restDuration: Math.max(0, state.restDuration + action.payload) }
        : state;
    case 'REPLACE_EXERCISE': {
      if (state.screen !== 'workout' || state.currentExercise.sets.some((s) => s.validated))
        return state;
      const workoutExercises = state.workoutExercises.slice();
      workoutExercises[state.activeExerciseIndex] = action.payload;
      return {
        ...state,
        workoutExercises,
        currentExercise: buildCurrentExercise(action.payload, state.sessionHistory),
      };
    }
    case 'NAVIGATE':
      return { ...state, screen: action.payload };

    case 'SET_PAIN_AREA':
      return { ...state, painArea: state.painArea === action.payload ? null : action.payload };

    case 'SET_ENERGY_LEVEL':
      return { ...state, energyLevel: action.payload };

    case 'UPDATE_SET_FIELD': {
      const { setId, field, value } = action.payload;
      return {
        ...state,
        currentExercise: {
          ...state.currentExercise,
          sets: state.currentExercise.sets.map((s) => (s.id === setId ? { ...s, [field]: value } : s)),
        },
      };
    }

    case 'VALIDATE_SET':
      return {
        ...state,
        resting: true,
        restDuration: state.currentExercise.restSeconds ?? state.preferences.defaultRestSeconds,
        restStarted: Date.now(),
        currentExercise: {
          ...state.currentExercise,
          sets: state.currentExercise.sets.map((s) =>
            s.id === action.payload ? { ...s, validated: true } : s
          ),
        },
      };

    case 'ADD_SET': {
      const nextId = state.currentExercise.sets.length + 1;
      return {
        ...state,
        currentExercise: {
          ...state.currentExercise,
          sets: [
            ...state.currentExercise.sets,
            { id: nextId, previous: '—', weight: '', reps: '', rpe: '', validated: false },
          ],
        },
      };
    }

    case 'END_REST':
      return { ...state, resting: false, restStarted: undefined };

    case 'SET_TIMER':
      return { ...state, timer: action.timer };

    case 'SET_PHASE':
      return { ...state, phase: action.phase, blocks: action.blocks, timer: undefined };

    case 'DISMISS_STRETCH_REMINDER':
      return { ...state, showStretchReminder: false };

    case 'END_WORKOUT': {
      if (!state.workoutStart) return state;
      const cleared: AppState = {
        ...state,
        workoutStart: undefined,
        workoutExercises: [],
        sessionExerciseLog: [],
        currentExercise: initialState.currentExercise,
        activeExerciseIndex: 0,
        phase: 'sets',
        timer: undefined,
        blocks: [],
        variant: 'gym',
        painArea: null,
        resting: false,
        restStarted: undefined,
        showStretchReminder: false,
      };
      const currentSummary = summarizeExercise(state.currentExercise);
      const fullLog =
        currentSummary.validatedSets > 0
          ? [...state.sessionExerciseLog, currentSummary]
          : state.sessionExerciseLog;

      if (fullLog.length === 0) {
        return { ...cleared, screen: 'dashboard' };
      }

      const activeProgram = state.programs.find((p) => p.id === state.activeProgramId);
      const activeDay = activeProgram?.days.find((d) => d.id === state.activeDayId);

      const totalTonnage = Math.round(fullLog.reduce((sum, ex) => sum + ex.tonnage, 0) * 10) / 10;
      const totalValidatedSets = fullLog.reduce((sum, ex) => sum + ex.validatedSets, 0);
      const rpeValues = fullLog.map((ex) => ex.averageRpe).filter((v): v is number => v !== null);
      const averageRpe =
        rpeValues.length > 0
          ? Math.round((rpeValues.reduce((sum, v) => sum + v, 0) / rpeValues.length) * 10) / 10
          : null;

      const session: WorkoutSession = {
        id: makeId('session'),
        startedAt: state.workoutStart,
        healthStatus: state.healthSync.enabled && state.workoutStart ? 'pending' : undefined,
        date: new Date().toISOString(),
        programName: activeProgram?.name ?? 'Programme',
        dayLabel:
          (activeDay?.label ?? 'Séance libre') +
          (state.variant === 'home' ? ' · Maison' : state.variant === 'pullups' ? ' · Tractions' : ''),
        blocks: action.blocks ?? state.blocks,
        exercises: fullLog,
        totalTonnage,
        totalValidatedSets,
        averageRpe,
      };

      const dayCount = activeProgram?.days.length ?? 1;
      const index = activeProgram?.days.findIndex((day) => day.id === state.activeDayId) ?? -1;
      const nextCyclePosition = ((index < 0 ? state.cyclePosition : index) + 1) % dayCount;

      return {
        ...cleared,
        screen: 'summary',
        sessionHistory: [session, ...state.sessionHistory],
        cyclePosition: nextCyclePosition,
      };
    }

    case 'SAVE_PROGRAM': {
      if (state.workoutStart && action.payload.id === state.activeProgramId) return state;
      const exists = state.programs.some((program) => program.id === action.payload.id);
      const programs = exists
        ? state.programs.map((program) => (program.id === action.payload.id ? action.payload : program))
        : [...state.programs, action.payload];
      const currentId = state.programs.find((p) => p.id === state.activeProgramId)?.days[
        state.cyclePosition
      ]?.id;
      const newIndex = action.payload.days.findIndex((day) => day.id === currentId);
      return {
        ...state,
        programs,
        editingProgramId: null,
        cyclePosition:
          action.payload.id === state.activeProgramId ? Math.max(newIndex, 0) : state.cyclePosition,
      };
    }

    case 'DELETE_PROGRAM': {
      if (state.workoutStart && action.payload === state.activeProgramId) return state;
      const programs = state.programs.filter((program) => program.id !== action.payload);
      const wasActive = state.activeProgramId === action.payload;
      const nextActiveProgram = wasActive ? programs[0] : undefined;
      return {
        ...state,
        programs,
        activeProgramId: nextActiveProgram?.id ?? state.activeProgramId,
        activeDayId: nextActiveProgram?.days[0]?.id ?? state.activeDayId,
        activeExerciseIndex: wasActive ? 0 : state.activeExerciseIndex,
        cyclePosition: wasActive ? 0 : state.cyclePosition,
        editingProgramId: state.editingProgramId === action.payload ? null : state.editingProgramId,
      };
    }

    case 'SET_ACTIVE_PROGRAM':
      if (state.workoutStart) return state;
      return { ...state, activeProgramId: action.payload, cyclePosition: 0 };

    case 'START_EDIT_PROGRAM':
      return { ...state, editingProgramId: action.payload };

    case 'STOP_EDIT_PROGRAM':
      return { ...state, editingProgramId: null };

    case 'PREPARE':
      if (state.workoutStart) return { ...state, screen: 'workout' };
      return {
        ...state,
        screen: 'checkin',
        pendingDay: { ...action.payload, from: state.screen },
        painArea: null,
      };

    case 'LOAD_WORKOUT_DAY': {
      if (state.workoutStart) return { ...state, screen: 'workout' };
      const { programId, dayId, exerciseIndex = 0, variant = 'gym' } = action.payload;
      const program = state.programs.find((item) => item.id === programId);
      const day = program?.days.find((item) => item.id === dayId);
      if (!day || day.isRestDay) return state;

      const workoutExercises = routineFor(day, variant).exercises;
      const template = workoutExercises[exerciseIndex];
      if (!template) return state;

      return {
        ...state,
        variant,
        workoutExercises,
        screen: 'workout',
        workoutStart: new Date().toISOString(),
        phase: day.warmup ? 'warmup' : 'sets',
        blocks: [],
        timer: undefined,
        restStarted: undefined,
        pendingDay: undefined,
        resting: false,
        activeProgramId: programId,
        activeDayId: dayId,
        activeExerciseIndex: exerciseIndex,
        currentExercise: buildCurrentExercise(template, state.sessionHistory),
        sessionExerciseLog: exerciseIndex === 0 ? [] : state.sessionExerciseLog,
      };
    }

    case 'INSERT_EXERCISES': {
      if (state.screen !== 'workout' || !action.payload.length) return state;
      const workoutExercises = [...state.workoutExercises];
      workoutExercises.splice(state.activeExerciseIndex + 1, 0, ...action.payload);
      return { ...state, workoutExercises };
    }
    case 'NEXT_EXERCISE_IN_DAY': {
      const nextIndex = state.activeExerciseIndex + 1;
      const template = state.workoutExercises[nextIndex];
      if (!template) return state;

      const completedExercise = summarizeExercise(state.currentExercise);

      return {
        ...state,
        activeExerciseIndex: nextIndex,
        resting: false,
        currentExercise: buildCurrentExercise(template, state.sessionHistory),
        sessionExerciseLog: [...state.sessionExerciseLog, completedExercise],
        showStretchReminder: true,
      };
    }

    case 'DELETE_SESSION':
      return { ...state, sessionHistory: state.sessionHistory.filter((s) => s.id !== action.payload) };

    case 'LOG_PLANNED_REST': {
      const activeProgram = state.programs.find((p) => p.id === state.activeProgramId);
      const activeDay = activeProgram?.days[state.cyclePosition];
      const dayCount = activeProgram?.days.length ?? 1;

      const entry: RestLogEntry = {
        id: makeId('rest'),
        date: new Date().toISOString(),
        programName: activeProgram?.name ?? null,
        dayLabel: activeDay?.label ?? 'Repos',
        planned: true,
      };

      return {
        ...state,
        restLog: [entry, ...state.restLog],
        cyclePosition: (state.cyclePosition + 1) % dayCount,
      };
    }

    case 'LOG_IMPROMPTU_REST': {
      const entry: RestLogEntry = {
        id: makeId('rest'),
        date: new Date().toISOString(),
        programName: null,
        dayLabel: null,
        planned: false,
      };
      return { ...state, restLog: [entry, ...state.restLog] };
    }

    case 'DELETE_REST_LOG':
      return { ...state, restLog: state.restLog.filter((r) => r.id !== action.payload) };

    case 'ADVANCE_CYCLE': {
      const activeProgram = state.programs.find((p) => p.id === state.activeProgramId);
      const dayCount = activeProgram?.days.length ?? 1;
      return { ...state, cyclePosition: (state.cyclePosition + 1) % dayCount };
    }

    case 'UPDATE_PROFILE':
      return { ...state, profile: { ...state.profile, ...action.payload } };

    case 'UPDATE_PREFERENCES': {
      const nextPreferences = { ...state.preferences, ...action.payload };
      return {
        ...state,
        preferences: nextPreferences,
        restDuration: state.resting ? state.restDuration : nextPreferences.defaultRestSeconds,
      };
    }

    case 'HEALTH_ENABLE':
      return {
        ...state,
        healthSync: {
          ...state.healthSync,
          enabled: action.enabled,
          consentVersion: 1,
          platform: action.enabled ? 'apple_health' : null,
        },
        sessionHistory: action.enabled
          ? state.sessionHistory
          : state.sessionHistory.map((x) =>
              x.healthStatus === 'pending' || x.healthStatus === 'failed'
                ? { ...x, healthStatus: undefined }
                : x
            ),
      };
    case 'HEALTH_RETRY':
      return {
        ...state,
        sessionHistory: state.sessionHistory.map((x) =>
          x.healthStatus === 'failed' ? { ...x, healthStatus: 'pending' } : x
        ),
      };
    case 'HEALTH_RESULT':
      if (!state.sessionHistory.some((x) => x.id === action.id && x.healthStatus === 'pending'))
        return state;
      return {
        ...state,
        healthSync: action.saved
          ? { ...state.healthSync, lastSyncDate: new Date().toISOString() }
          : state.healthSync,
        sessionHistory: state.sessionHistory.map((x) =>
          x.id === action.id ? { ...x, healthStatus: action.saved ? 'saved' : 'failed' } : x
        ),
      };

    case 'RESET_ALL_DATA':
      return {
        ...initialState,
        profile: state.profile,
        isHydrated: true,
      };

    default:
      return state;
  }
}

type AppContextType = {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  storageWarning: string;
};

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [readFailed, setReadFailed] = useState(false);
  const [writeFailed, setWriteFailed] = useState(false);

  useEffect(() => {
    const hydrate = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          dispatch({ type: 'HYDRATE', payload: JSON.parse(stored) as Partial<PersistedState> });
        } else {
          dispatch({ type: 'HYDRATE', payload: {} });
        }
      } catch (error) {
        // Never replace an unreadable user save with the initial sample program.
        setReadFailed(true);
        console.warn('Impossible de charger les données locales', error);
        dispatch({ type: 'HYDRATE', payload: {} });
      }
    };

    hydrate();
  }, []);

  useEffect(() => {
    if (!state.isHydrated || readFailed) return;

    const dataToPersist: PersistedState = {
      journal: state.journal,
      cutInstalled: state.cutInstalled,
      programs: state.programs,
      activeProgramId: state.activeProgramId,
      activeDayId: state.activeDayId,
      activeExerciseIndex: state.activeExerciseIndex,
      workoutStart: state.workoutStart,
      workoutExercises: state.workoutExercises,
      sessionExerciseLog: state.sessionExerciseLog,
      currentExercise: state.currentExercise,
      phase: state.phase,
      blocks: state.blocks,
      timer: state.timer,
      variant: state.variant,
      painArea: state.painArea,
      resting: state.resting,
      restStarted: state.restStarted,
      restDuration: state.restDuration,
      cyclePosition: state.cyclePosition,
      energyLevel: state.energyLevel,
      sessionHistory: state.sessionHistory,
      restLog: state.restLog,
      profile: state.profile,
      preferences: state.preferences,
      healthSync: state.healthSync,
    };

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(dataToPersist))
      .then(() => setWriteFailed(false))
      .catch((error) => {
        setWriteFailed(true);
        console.warn('Impossible de sauvegarder les données locales', error);
      });
  }, [
    readFailed,
    state.isHydrated,
    state.journal,
    state.cutInstalled,
    state.programs,
    state.activeProgramId,
    state.activeDayId,
    state.activeExerciseIndex,
    state.workoutStart,
    state.workoutExercises,
    state.sessionExerciseLog,
    state.currentExercise,
    state.phase,
    state.blocks,
    state.timer,
    state.variant,
    state.painArea,
    state.resting,
    state.restStarted,
    state.restDuration,
    state.cyclePosition,
    state.energyLevel,
    state.sessionHistory,
    state.restLog,
    state.profile,
    state.preferences,
    state.healthSync,
  ]);

  const sending = React.useRef(false);
  useEffect(() => {
    const next = state.sessionHistory.find((x) => x.healthStatus === 'pending');
    if (!appleHealth || !state.healthSync.enabled || !next?.startedAt || sending.current) return;
    sending.current = true;
    const finish = (saved: boolean) => {
      sending.current = false;
      dispatch({ type: 'HEALTH_RESULT', id: next.id, saved });
    };
    appleHealth
      .save(next.id, Date.parse(next.startedAt) / 1000, Date.parse(next.date) / 1000)
      .then(finish, () => finish(false));
  }, [state.healthSync.enabled, state.sessionHistory]);

  const storageWarning = readFailed
    ? 'Données inaccessibles. Sauvegarde suspendue pour protéger ton historique.'
    : writeFailed
      ? 'Sauvegarde impossible. Vérifie l’espace libre sur ton appareil.'
      : '';
  return (
    <AppContext.Provider value={{ state, dispatch, storageWarning }}>{children}</AppContext.Provider>
  );
}

export function useAppContext(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppContext doit etre utilise a l'interieur d'un AppProvider");
  }
  return ctx;
}
