import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Program, ProgramDay, useAppContext } from '../context/AppContext';
import { RoutineDetails } from '../components/RoutineDetails';
import { c, s } from '../theme/colors';
import { Button, Link, Round, Sheet, Title } from '../components/UI';
import { Icon } from '../components/Icon';
import { dayInfo, count } from '../metrics';

export default function ProgramsScreen() {
  const { state, dispatch } = useAppContext();
  const [selected, select] = useState<Program>();
  const [removing, remove] = useState(false);
  const [preview, showPreview] = useState<ProgramDay>();
  const ongoing = !!state.workoutStart;
  const resume = () => dispatch({ type: 'NAVIGATE', payload: 'workout' });
  const close = () => {
    select(undefined);
    remove(false);
  };
  function edit(program?: Program) {
    close();
    if (program) dispatch({ type: 'START_EDIT_PROGRAM', payload: program.id });
    else dispatch({ type: 'STOP_EDIT_PROGRAM' });
    dispatch({ type: 'NAVIGATE', payload: 'program-builder' });
  }
  const programs = [...state.programs].sort(
    (a, b) => Number(b.id === state.activeProgramId) - Number(a.id === state.activeProgramId)
  );
  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
        <Title>Programmes</Title>
        {programs.map((program) => {
          const active = program.id === state.activeProgramId;
          const locked = active && ongoing;
          return (
            <View style={s.card} key={program.id}>
              <View style={s.spread}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={[s.label, { color: active ? c.accent : c.muted }]}>
                    {active ? 'Cycle actif · ' : ''}
                    {count(program.days.length, 'jour')}
                  </Text>
                  <Text style={s.section}>{program.name}</Text>
                </View>
                {!locked && <Round
                  icon="more"
                  background={c.raised}
                  label={'Options de ' + program.name}
                  onPress={() => select(program)}
                />}
              </View>
              {!!program.guidance && <Text style={s.muted}>{program.guidance}</Text>}
              {program.days.map((day, i) => {
                const current = active && (ongoing ? day.id === state.activeDayId : i === state.cyclePosition);
                const tint = day.isRestDay ? c.cool : current ? c.accent : c.text;
                return (
                  <View key={day.id}>
                    <View style={s.divider} />
                    <Pressable
                      disabled={day.isRestDay}
                      accessibilityRole={day.isRestDay ? undefined : 'button'}
                      onPress={() => {
                        if (ongoing) return current ? resume() : showPreview(day);
                        dispatch({ type: 'PREPARE', payload: { programId: program.id, dayId: day.id } });
                      }}
                      style={({ pressed }) => [
                        s.row,
                        { paddingVertical: 16, opacity: pressed ? 0.6 : 1 },
                      ]}
                    >
                      <View
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 14,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: day.isRestDay ? '#302D43' : current ? '#41291E' : c.raised,
                        }}
                      >
                        {day.isRestDay ? (
                          <Icon name="moon" color={c.cool} />
                        ) : (
                          <Text style={[s.heading, { color: tint }]}>
                            {String(i + 1).padStart(2, '0')}
                          </Text>
                        )}
                      </View>
                      <View style={{ flex: 1, gap: 3 }}>
                        <Text style={[s.heading, { color: tint }]}>{day.label}</Text>
                        <Text style={s.muted}>
                          {day.isRestDay
                            ? (day.focus ?? 'Jour ' + (i + 1) + ' · Récupération')
                            : dayInfo(day)}
                          {day.home ? ' · Maison possible' : ''}
                        </Text>
                      </View>
                      {!day.isRestDay && <Icon name={ongoing && !current ? 'right' : 'play'} size={18} color={tint} />}
                    </Pressable>
                  </View>
                );
              })}
              <View style={s.divider} />
              <View style={s.spread}>
                {locked
                  ? <Link label="Reprendre la séance" onPress={resume} icon="play" />
                  : <Link label="Modifier" onPress={() => edit(program)} icon="edit" />}
                {!active && !ongoing && (
                  <Link
                    label="Activer"
                    icon="check"
                    onPress={() => dispatch({ type: 'SET_ACTIVE_PROGRAM', payload: program.id })}
                  />
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
      <View style={s.footer}>
        <Button icon="plus" label="Créer un programme" onPress={() => edit()} />
      </View>
      {preview && (
        <Sheet visible title={preview.label} close={() => showPreview(undefined)}>
          <Text style={s.muted}>Termine ta séance en cours avant d’en démarrer une autre.</Text>
          <RoutineDetails plan={preview} warmup={preview.warmup} />
          <Button label="Reprendre la séance en cours" onPress={resume} />
        </Sheet>
      )}
      <Sheet
        visible={!!selected}
        title={removing ? 'Supprimer ce programme ?' : (selected?.name ?? '')}
        close={close}
      >
        {selected &&
          (removing ? (
            <>
              <Text style={s.muted}>
                « {selected.name} » sera supprimé. Les séances déjà enregistrées resteront dans ton
                historique.
              </Text>
              <Button
                label="Supprimer"
                variant="danger"
                onPress={() => {
                  dispatch({ type: 'DELETE_PROGRAM', payload: selected.id });
                  close();
                }}
              />
              <Button label="Annuler" variant="secondary" onPress={close} />
            </>
          ) : (
            <>
              <Button
                label="Modifier le programme"
                variant="secondary"
                icon="edit"
                onPress={() => edit(selected)}
              />
              {programs.length > 1 ? (
                <Button
                  icon="trash"
                  variant="danger"
                  label="Supprimer le programme"
                  onPress={() => remove(true)}
                />
              ) : (
                <Text style={s.muted}>Conserve au moins un programme pour suivre ton cycle.</Text>
              )}
            </>
          ))}
      </Sheet>
    </>
  );
}
