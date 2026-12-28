import { ExerciseArt } from '../components/ExerciseArt';
import { useWorkoutWatch } from '../watch';
import { WorkoutTools } from '../components/WorkoutTools';
import { groupFor } from '../progress';
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { ExercisePicker } from '../components/ExercisePicker';
import { asExercise } from '../exerciseLibrary';
import { comparisonHint } from '../strengthReport';
import { TimedStep } from '../components/TimedStep';
import { RoutineDetails } from '../components/RoutineDetails';
import { routineFor, restLabel, target } from '../trainingPlan';
import { BlockResult, useAppContext } from '../context/AppContext';
import { c, s } from '../theme/colors';
import { Button, Link, Sheet } from '../components/UI';
import { Icon } from '../components/Icon';
import SetRow, { SetHeader } from '../components/SetRow';
import RestTimer from '../components/RestTimer';
import { count, displayWeight, num } from '../metrics';

export default function WorkoutScreen() {
  const { state, dispatch } = useAppContext();
  const {
    currentExercise: exercise,
    preferences,
    resting,
    restStarted,
    restDuration,
    painArea,
    activeExerciseIndex: index,
  } = state;
  const [exit, setExit] = useState(false);
  const [error, warn] = useState('');
  const program = state.programs.find((p) => p.id === state.activeProgramId);
  const day = program?.days.find((d) => d.id === state.activeDayId);
  const plan = day && routineFor(day, state.variant);
  const current = state.workoutExercises[index];
  const next = state.workoutExercises[index + 1];
  const [picking, setPicking] = useState<false | 'add' | 'replace'>(false);
  const hint = comparisonHint(exercise.name);
  const [preview, showPreview] = useState(false);
  const { phase, blocks: results, workoutExercises } = state;
  const offset = typeof phase === 'number' ? workoutExercises.length : index + (phase === 'sets' ? 1 : 0);
  const upcoming = {
    exercises: workoutExercises.slice(offset),
    finish: plan?.finish?.slice(typeof phase === 'number' ? phase + 1 : 0),
  };
  const hasUpcoming = !!(upcoming.exercises.length || upcoming.finish?.length);
  const block =
    phase === 'warmup' ? day?.warmup : typeof phase === 'number' ? plan?.finish?.[phase] : undefined;
  function advanceBlock(done?: BlockResult) {
    const blocks = done ? [...results, done] : results;
    if (phase === 'warmup') dispatch({ type: 'SET_PHASE', phase: 'sets', blocks });
    else if (typeof phase === 'number' && plan?.finish?.[phase + 1])
      dispatch({ type: 'SET_PHASE', phase: phase + 1, blocks });
    else dispatch({ type: 'END_WORKOUT', blocks });
  }
  const pending = exercise.sets.find((set) => !set.validated);
  const completed = exercise.sets.filter((set) => set.validated).length;
  const logged = completed + state.sessionExerciseLog.reduce((n, x) => n + x.validatedSets, 0);
  const unit = preferences.weightUnit;
  function validate(id: number) {
    const set = exercise.sets.find((x) => x.id === id);
    if (!set || set.validated) return;
    if ((!exercise.hold || set.reps) && (!Number.isInteger(num(set.reps)) || num(set.reps) < 1))
      return warn(
        exercise.hold
          ? 'Indique une durée positive ou laisse le champ vide.'
          : 'Indique le nombre de répétitions de la série ' + id + '.'
      );
    if (set.weight && !(num(set.weight) >= 0)) return warn('Vérifie la charge de la série ' + id + '.');
    if (set.rpe && !(num(set.rpe) >= 0 && num(set.rpe) <= 10))
      return warn('Le RPE doit être compris entre 0 et 10.');
    warn('');
    dispatch({ type: 'VALIDATE_SET', payload: id });
  }
  useWorkoutWatch(phase === 'sets' && !exit && !picking, validate);
  const end = () => dispatch({ type: 'END_WORKOUT' });
  const more = () => dispatch({ type: 'ADD_SET' });
  const previous = pending?.previous.split(' × ');
  return (
    <>
      <View style={[s.spread, { paddingHorizontal: 16, paddingTop: 4 }]}>
        <Link label="Accueil" icon="home" color={c.text}
          onPress={() => dispatch({ type: 'NAVIGATE', payload: 'dashboard' })} />
        {hasUpcoming && (
          <Link label="À suivre" icon="stack" color={c.cool} onPress={() => showPreview(true)} />
        )}
        <Link label="Terminer" onPress={() => setExit(true)} />
      </View>
      {block ? (
        <TimedStep
          block={block}
          key={phase}
          remaining={
            phase === 'warmup'
              ? current?.name
              : typeof phase === 'number'
                ? plan?.finish?.[phase + 1]?.name
                : undefined
          }
          guidance={phase === 'warmup' ? program?.guidance : undefined}
          onNext={advanceBlock}
        />
      ) : (
        <>
          <ScrollView
            key={index + exercise.name}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={s.content}
          >
            <View style={{ gap: 10 }}>
              <Text style={s.body}>{day?.label}</Text>
              <Text style={[s.label, { color: c.accent }]}>
                Exercice {index + 1} sur {state.workoutExercises.length}
              </Text>
              <ExerciseArt name={exercise.name} group={exercise.muscleGroup} wide />
              <Text style={s.title} accessibilityRole="header">
                {exercise.name || 'Exercice ' + (index + 1)}
              </Text>
              {!!(exercise.muscleGroup || exercise.grip) && (
                <Text style={s.muted}>
                  {[exercise.muscleGroup, exercise.grip].filter(Boolean).join(' · ')}
                </Text>
              )}
              {(!!current?.goal || !!current?.restSeconds) && (
                <Text style={s.action}>
                  {target(current)}
                  {current.restSeconds ? ' · Repos ' + restLabel(current) : ''}
                </Text>
              )}
              <View style={[s.row, { gap: 5 }]}>
                {exercise.sets.map((set) => (
                  <View
                    key={set.id}
                    style={{
                      flex: 1,
                      height: 6,
                      borderRadius: 4,
                      backgroundColor: set.validated ? c.green : set === pending ? c.accent : c.line,
                    }}
                  />
                ))}
              </View>
            </View>
            <WorkoutTools key={index + exercise.name} replace={() => setPicking('replace')} />
            {painArea && (
              <View style={s.row}>
                <Icon name="info" color={c.accent} />
                <Text style={s.body}>Zone sensible · {painArea}</Text>
              </View>
            )}
            <View style={[s.card, { padding: 14 }]}>
              <View style={s.spread}>
                <Text style={s.heading}>Séries</Text>
                <Text style={s.muted}>
                  {completed} / {exercise.sets.length}{' '}
                  {exercise.sets.length > 1 ? 'validées' : 'validée'}
                </Text>
              </View>
              {!!hint && <Text style={[s.muted, { color: c.cool }]}>{hint}</Text>}
              <SetHeader unit={unit} hold={exercise.hold} />
              {exercise.sets.map((set, i) => (
                <SetRow
                  key={set.id}
                  set={set}
                  index={i}
                  unit={unit}
                  hold={exercise.hold}
                  goal={current?.goal}
                  done={set.validated}
                  active={set === pending}
                  validate={() => validate(set.id)}
                  update={(field, value) => {
                    warn('');
                    dispatch({ type: 'UPDATE_SET_FIELD', payload: { setId: set.id, field, value } });
                  }}
                />
              ))}
              <Link
                icon="plus"
                label={
                  current?.optionalFourth && exercise.sets.length === 3
                    ? 'Ajouter la 4ᵉ série facultative'
                    : 'Ajouter une série'
                }
                onPress={more}
              />
            </View>
            {!exercise.hold && previous?.length === 2 && (
              <Text style={s.muted}>
                Précédemment · {displayWeight(previous[0], unit) || '0'} {unit} × {previous[1]}
              </Text>
            )}
            {next && <Link label={'Ensuite · ' + next.name} color={c.cool} onPress={() => showPreview(true)} />}
            <Button
              icon="stack"
              label="Ajouter des exercices"
              variant="secondary"
              onPress={() => setPicking('add')}
            />
          </ScrollView>
          <View style={s.footer}>
            {!!error && (
              <Text accessibilityRole="alert" style={[s.muted, { color: c.red }]}>
                {error}
              </Text>
            )}
            {resting && restStarted ? (
              <RestTimer
                key={restStarted}
                started={restStarted}
                duration={restDuration}
                adjust={(payload) => dispatch({ type: 'ADJUST_REST', payload })}
                onFinish={() => dispatch({ type: 'END_REST' })}
              />
            ) : pending ? (
              <Button
                icon="check"
                label={'Valider la série ' + pending.id}
                onPress={() => validate(pending.id)}
              />
            ) : !completed ? (
              <Button icon="plus" label="Ajouter une série" onPress={more} />
            ) : next ? (
              <Button
                label="Exercice suivant"
                icon="arrow"
                onPress={() => dispatch({ type: 'NEXT_EXERCISE_IN_DAY' })}
              />
            ) : plan?.finish?.length ? (
              <Button
                icon="arrow"
                label={'Continuer · ' + plan.finish[0].name}
                onPress={() => dispatch({ type: 'SET_PHASE', phase: 0, blocks: results })}
              />
            ) : (
              <Button label="Terminer la séance" icon="check" onPress={end} />
            )}
          </View>
        </>
      )}
      {preview && (
        <Sheet visible title="À suivre" close={() => showPreview(false)}
          footer={<Button label="Retour à la séance" onPress={() => showPreview(false)} />}>
          <Text style={s.muted}>En cours · {block?.name ?? exercise.name}</Text>
          <RoutineDetails plan={upcoming} offset={offset} />
        </Sheet>
      )}
      {picking && (
        <ExercisePicker
          live
          replaceGroup={picking === 'replace' ? groupFor(exercise.muscleGroup) : undefined}
          onClose={() => setPicking(false)}
          onAdd={(items) => {
            if (picking === 'replace') {
              dispatch({
                type: 'REPLACE_EXERCISE',
                payload: asExercise(items[0], Math.max(1, exercise.sets.length)),
              });
              warn('');
            } else dispatch({ type: 'INSERT_EXERCISES', payload: items.map((m) => asExercise(m, 1)) });
            setPicking(false);
          }}
        />
      )}
      <Sheet title="Terminer la séance ?" visible={exit} close={() => setExit(false)}>
        <Text style={s.body}>
          {logged
            ? 'Seules les séries validées seront enregistrées (' + count(logged, 'série') + ').'
            : 'Aucune série validée. Tu peux quitter sans enregistrer ni avancer le cycle.'}
        </Text>
        <Button
          label={logged ? 'Enregistrer et terminer' : 'Quitter sans enregistrer'}
          variant={logged ? 'primary' : 'danger'}
          onPress={end}
        />
        <Button variant="secondary" label="Continuer la séance" onPress={() => setExit(false)} />
      </Sheet>
    </>
  );
}
