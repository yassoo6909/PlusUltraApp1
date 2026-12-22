import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import { useEffect, useRef } from 'react';
import { useAppContext } from './context/AppContext';
import { load, num } from './metrics';

type Command = { id: string; action: string };
type Watch = {
  sync: (snapshot: string) => void;
  addListener: (event: 'command', handler: (msg: Command) => void) => { remove: () => void };
};
export const watch = Platform.OS === 'ios' ? requireOptionalNativeModule<Watch>('PlusUltraWatch') : null;

export function useWorkoutWatch(enabled: boolean, validate: (id: number) => void) {
  const { state, dispatch } = useAppContext();
  const { currentExercise: exercise, preferences, resting, restStarted, restDuration } = state;
  const pending = exercise.sets.find((x) => !x.validated);
  const callback = useRef(validate);
  callback.current = validate;
  useEffect(() => {
    const link = watch;
    if (!link || !preferences.watchEnabled) return;
    if (!enabled) {
      link.sync('{}');
      return;
    }
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
    let used = false;
    const sub = link.addListener('command', (message) => {
      if (message.id !== id || used) return;
      used = true;
      if (resting) {
        if (message.action === 'skip') dispatch({ type: 'END_REST' });
        if (message.action === 'plus' || message.action === 'minus')
          dispatch({ type: 'ADJUST_REST', payload: message.action === 'plus' ? 30 : -30 });
      } else if (message.action === 'validate' && pending) callback.current(pending.id);
    });
    const detail = pending
      ? 'Série ' +
        pending.id +
        ' · ' +
        (pending.weight ? load(num(pending.weight), preferences.weightUnit) + ' × ' : '') +
        (pending.reps || '—') +
        (exercise.hold ? ' s' : ' rép.') +
        (pending.rpe ? ' · RPE ' + pending.rpe : '')
      : 'Exercice terminé';
    const ready =
      pending &&
      Number.isInteger(num(pending.reps)) &&
      num(pending.reps) > 0 &&
      num(pending.weight) >= 0 &&
      num(pending.rpe) >= 0 &&
      num(pending.rpe) <= 10;
    link.sync(
      JSON.stringify({
        id,
        title: exercise.name,
        detail,
        ready,
        until: resting && restStarted ? restStarted / 1000 + restDuration : undefined,
      })
    );
    return () => sub.remove();
  }, [enabled, exercise, preferences, resting, restStarted, restDuration, dispatch, pending]);
  useEffect(
    () => () => {
      if (preferences.watchEnabled) watch?.sync('{}');
    },
    [preferences.watchEnabled]
  );
}
