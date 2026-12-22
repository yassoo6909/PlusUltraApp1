import { ExerciseArt } from '../components/ExerciseArt';
// src/screens/ProgramBuilderScreen.tsx
// Création et édition d'un programme avec jours d'entraînement et jours de repos.

import { ExercisePicker } from '../components/ExercisePicker';
import { asExercise } from '../exerciseLibrary';
import { comparisonHint } from '../strengthReport';
import { target, restLabel } from '../trainingPlan';
import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, Field, Link, Round, Section } from '../components/UI';
import SetRow, { SetHeader } from '../components/SetRow';
import { count, num } from '../metrics';
import { Alert } from '../Alert';
import { c, s } from '../theme/colors';
import { useAppContext, Program, ProgramDay, ExerciseTemplate } from '../context/AppContext';

function makeLocalId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function emptyExercise(): ExerciseTemplate {
  return {
    name: '',
    muscleGroup: '',
    grip: '',
    targetSets: [{ weight: '', reps: '', rpe: '' }],
  };
}

function emptyTrainingDay(index: number): ProgramDay {
  return {
    id: makeLocalId('day'),
    label: `Jour ${index + 1}`,
    isRestDay: false,
    exercises: [],
  };
}

function restDay(): ProgramDay {
  return {
    id: makeLocalId('repos'),
    label: 'Repos',
    isRestDay: true,
    exercises: [],
  };
}

export default function ProgramBuilderScreen() {
  const { state, dispatch } = useAppContext();
  const { editingProgramId, programs } = state;

  const existingProgram = useMemo(
    () => programs.find((p) => p.id === editingProgramId) ?? null,
    [programs, editingProgramId]
  );

  const [opened, open] = useState<number | null>(null);
  const [picking, setPicking] = useState(false);
  const [home, setHome] = useState(false);
  const [programName, setProgramName] = useState(existingProgram?.name ?? '');
  const [days, setDays] = useState<ProgramDay[]>(
    existingProgram
      ? existingProgram.days.map((d) => ({ ...d, exercises: [...d.exercises] }))
      : [emptyTrainingDay(0)]
  );
  const [expandedDayId, setExpandedDayId] = useState<string | null>(days[0]?.id ?? null);

  const goBack = () => {
    dispatch({ type: 'STOP_EDIT_PROGRAM' });
    dispatch({ type: 'NAVIGATE', payload: 'programs' });
  };

  const addTrainingDay = () => {
    const newDay = emptyTrainingDay(days.length);
    setDays((prev) => [...prev, newDay]);
    setExpandedDayId(newDay.id);
    open(null);
    setHome(false);
  };

  const addRestDay = () => {
    const newDay = restDay();
    setDays((prev) => [...prev, newDay]);
  };

  const removeDay = (dayId: string) => {
    if (days.length <= 1) {
      Alert.alert('Impossible', 'Un programme doit contenir au moins un jour.');
      return;
    }
    setDays((prev) => prev.filter((d) => d.id !== dayId));
  };

  const updateDayLabel = (dayId: string, label: string) => {
    setDays((prev) => prev.map((d) => (d.id === dayId ? { ...d, label } : d)));
  };

  const toggleExpanded = (dayId: string) => {
    open(null);
    setHome(false);
    setExpandedDayId((prev) => (prev === dayId ? null : dayId));
  };

  const current = days.find((d) => d.id === expandedDayId);
  const exercises = (home && current?.home ? current.home : current)?.exercises ?? [];

  function replaceExercises(next: ExerciseTemplate[]) {
    setDays((prev) =>
      prev.map((day) => {
        if (day.id !== expandedDayId) return day;
        if (home && day.home) return { ...day, home: { ...day.home, exercises: next } };
        return { ...day, exercises: next };
      })
    );
  }
  function addExercises(added: ExerciseTemplate[]) {
    open(exercises.length);
    replaceExercises([...exercises, ...added]);
    setPicking(false);
  }
  function updateExercise(index: number, fields: Partial<ExerciseTemplate>) {
    replaceExercises(exercises.map((ex, i) => (index === i ? { ...ex, ...fields } : ex)));
  }
  const handleSave = () => {
    const trimmedName = programName.trim();
    if (trimmedName.length === 0) {
      Alert.alert('Nom manquant', 'Donne un nom à ton programme avant de sauvegarder.');
      return;
    }

    for (const day of days) {
      if (!day.label.trim()) return Alert.alert('Jour sans nom', 'Donne un nom à chaque jour du cycle.');
      if (day.isRestDay) continue;
      for (const routine of [day, day.home]) {
        if (!routine) continue;
        if (!routine.exercises.length) {
          setExpandedDayId(day.id);
          setHome(routine === day.home);
          open(null);
          return Alert.alert(day.label, 'Ajoute au moins un exercice à cette séance.');
        }
        for (const [i, exercise] of routine.exercises.entries()) {
          const problem = !exercise.name.trim()
            ? 'Indique un nom pour cet exercice.'
            : !exercise.targetSets.length
              ? 'Ajoute au moins une série.'
              : exercise.restSeconds !== undefined && exercise.restSeconds < 1
                ? 'Indique un repos positif ou laisse le champ vide.'
                : exercise.targetSets.some((set) => set.reps && num(set.reps) < 1)
                  ? 'La durée ou le nombre de répétitions doit être positif.'
                  : exercise.targetSets.some(
                        (set) => set.rpe && !(num(set.rpe) >= 0 && num(set.rpe) <= 10)
                      )
                    ? 'Le RPE doit être compris entre 0 et 10.'
                    : '';
          if (problem) {
            setExpandedDayId(day.id);
            setHome(routine === day.home);
            open(i);
            return Alert.alert(day.label + ' · Exercice ' + (i + 1), problem);
          }
        }
      }
    }
    const program: Program = {
      ...existingProgram,
      id: existingProgram?.id ?? makeLocalId('program'),
      name: trimmedName,
      days,
    };

    dispatch({ type: 'SAVE_PROGRAM', payload: program });
    dispatch({ type: 'NAVIGATE', payload: 'programs' });
  };

  const unit = state.preferences.weightUnit;
  return (
    <>
      <View style={[s.spread, { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }]}>
        <Round icon="left" label="Retour aux programmes" onPress={goBack} />
        <Text style={[s.heading, { flex: 1, textAlign: 'center' }]}>
          {existingProgram ? 'Modifier le programme' : 'Nouveau programme'}
        </Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.content}
      >
        <View style={{ gap: 9 }}>
          <Text style={s.label}>Nom du programme</Text>
          <Field
            value={programName}
            placeholder="Ex. Force et volume"
            style={{ backgroundColor: c.surface }}
            onChangeText={setProgramName}
          />
        </View>
        <Section>{'Cycle · ' + count(days.length, 'jour')}</Section>
        {days.map((day, d) => {
          const expanded = expandedDayId === day.id && !day.isRestDay;
          return (
            <View style={[s.card, { padding: 14 }]} key={day.id}>
              <View style={s.spread}>
                {day.isRestDay ? (
                  <Text style={[s.heading, { color: c.cool }]}>Jour {d + 1} · Repos</Text>
                ) : (
                  <View style={{ flex: 1 }}>
                    <Link
                      icon={expanded ? 'down' : 'right'}
                      label={
                        expanded
                          ? 'Jour ' + (d + 1)
                          : day.label + ' · ' + count(day.exercises.length, 'exercice')
                      }
                      onPress={() => toggleExpanded(day.id)}
                    />
                  </View>
                )}
                {days.length > 1 && (
                  <Round
                    icon="trash"
                    label={'Retirer le jour ' + (d + 1)}
                    color={c.muted}
                    onPress={() => removeDay(day.id)}
                  />
                )}
              </View>
              {expanded && (
                <>
                  <Field
                    placeholder="Nom du jour"
                    value={day.label}
                    onChangeText={(v) => updateDayLabel(day.id, v)}
                  />
                  {day.home && (
                    <View style={[s.row, { gap: 6 }]}>
                      {['Salle', 'Maison'].map((mode, i) => (
                        <Button
                          key={mode}
                          style={{ flex: 1, minHeight: 44 }}
                          label={mode}
                          variant={home === (i === 1) ? 'primary' : 'secondary'}
                          onPress={() => {
                            setHome(i === 1);
                            open(null);
                          }}
                        />
                      ))}
                    </View>
                  )}
                  {exercises.map((ex, i) => (
                    <View key={i} style={{ gap: 10 }}>
                      <View style={s.divider} />
                      <View style={s.spread}>
                        <ExerciseArt name={ex.name} group={ex.muscleGroup} size={44} />
                        <View style={s.fill}>
                          <Link
                            icon={opened === i ? 'down' : 'right'}
                            label={ex.name || 'Exercice ' + (i + 1)}
                            color={c.text}
                            onPress={() => open(opened === i ? null : i)}
                          />
                        </View>
                        {opened !== i && <Text style={s.muted}>{target(ex)}</Text>}
                        <Round
                          icon="minus"
                          label={'Retirer l’exercice ' + (i + 1)}
                          color={c.red}
                          onPress={() => {
                            replaceExercises(exercises.filter((_, index) => index !== i));
                            open(null);
                          }}
                        />
                      </View>
                      {opened === i && (
                        <>
                          <Field
                            placeholder="Nom de l’exercice"
                            value={ex.name}
                            onChangeText={(v) => updateExercise(i, { name: v })}
                          />
                          <View style={[s.row, { gap: 8 }]}>
                            <Field
                              style={{ flex: 1, minWidth: 0 }}
                              placeholder="Muscle"
                              value={ex.muscleGroup}
                              onChangeText={(v) => updateExercise(i, { muscleGroup: v })}
                            />
                            <Field
                              style={{ flex: 1, minWidth: 0 }}
                              placeholder="Prise"
                              value={ex.grip}
                              onChangeText={(v) => updateExercise(i, { grip: v })}
                            />
                          </View>
                          <View style={s.spread}>
                            <Text style={s.muted}>Repos en secondes</Text>
                            <Field
                              style={{ width: 95, textAlign: 'center' }}
                              accessibilityLabel="Repos en secondes"
                              placeholder={String(state.preferences.defaultRestSeconds)}
                              keyboardType="number-pad"
                              value={String(ex.restSeconds ?? '')}
                              onChangeText={(v) => {
                                if (/^\d{0,4}$/.test(v))
                                  updateExercise(i, {
                                    restSeconds: v ? Number(v) : undefined,
                                    maxRestSeconds: undefined,
                                  });
                              }}
                            />
                          </View>
                          <Text style={[s.label, { marginTop: 8 }]}>Séries cibles</Text>
                          {!!comparisonHint(ex.name) && (
                            <Text style={[s.muted, { color: c.cool }]}>{comparisonHint(ex.name)}</Text>
                          )}
                          {!!ex.goal && (
                            <Text style={s.muted}>
                              {target(ex)}
                              {ex.restSeconds ? ' · Repos ' + restLabel(ex) : ''}
                            </Text>
                          )}
                          <SetHeader unit={unit} hold={ex.hold} />
                          {ex.targetSets.map((set, j) => (
                            <SetRow
                              key={j}
                              hold={ex.hold}
                              goal={ex.goal}
                              index={j}
                              set={set}
                              unit={unit}
                              update={(field, v) =>
                                updateExercise(i, {
                                  targetSets: ex.targetSets.map((x, k) =>
                                    k === j ? { ...x, [field]: v } : x
                                  ),
                                })
                              }
                              remove={
                                ex.targetSets.length > 1
                                  ? () =>
                                      updateExercise(i, {
                                        targetSets: ex.targetSets.filter((_, k) => k !== j),
                                      })
                                  : undefined
                              }
                            />
                          ))}
                          <View style={[s.spread, { flexWrap: 'wrap' }]}>
                            <Link
                              label="Ajouter une série"
                              icon="plus"
                              onPress={() =>
                                updateExercise(i, {
                                  targetSets: [...ex.targetSets, { weight: '', reps: '', rpe: '' }],
                                })
                              }
                            />
                            <Link
                              label="Dupliquer la dernière"
                              icon="stack"
                              onPress={() =>
                                updateExercise(i, {
                                  targetSets: [
                                    ...ex.targetSets,
                                    { ...ex.targetSets[ex.targetSets.length - 1] },
                                  ],
                                })
                              }
                            />
                          </View>
                        </>
                      )}
                    </View>
                  ))}
                  <View style={{ gap: 4 }}>
                    <Button
                      icon="stack"
                      label="Ajouter des exercices"
                      variant="secondary"
                      onPress={() => setPicking(true)}
                    />
                    <View style={{ alignItems: 'center' }}>
                      <Link
                        label="Créer un exercice sur mesure"
                        icon="edit"
                        onPress={() => addExercises([emptyExercise()])}
                      />
                    </View>
                  </View>
                </>
              )}
            </View>
          );
        })}
        <View style={[s.row, { flexWrap: 'wrap' }]}>
          <Button
            style={{ flexGrow: 1, paddingHorizontal: 12 }}
            icon="plus"
            label="Jour de séance"
            onPress={addTrainingDay}
            variant="secondary"
          />
          <Button
            style={{ flexGrow: 1, paddingHorizontal: 12 }}
            icon="moon"
            label="Repos"
            onPress={addRestDay}
            variant="secondary"
          />
        </View>
      </ScrollView>
      {picking && (
        <ExercisePicker
          onClose={() => setPicking(false)}
          onAdd={(items) => addExercises(items.map((m) => asExercise(m, 3)))}
        />
      )}
      <View style={[s.footer, s.detailFooter]}>
        <Button icon="check" label="Enregistrer le programme" onPress={handleSave} />
      </View>
    </>
  );
}
