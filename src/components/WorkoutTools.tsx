import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useAppContext } from '../context/AppContext';
import { suggestion } from '../progress';
import { load, dateLabel } from '../metrics';
import { Button, Link, Field, Sheet } from './UI';
import { c, s } from '../theme/colors';

export function WorkoutTools({ replace }: { replace: () => void }) {
  const { state, dispatch } = useAppContext();
  const { currentExercise: ex, journal } = state;
  const [open, show] = useState(false);
  const saved = journal.pains.find((p) => p.exercise === ex.name);
  const [area, select] = useState(state.painArea || saved?.area || '');
  const [score, rate] = useState<number>();
  const [note, write] = useState('');
  const clean = ex.sets.every((x) => !x.validated);
  const tip = suggestion(
    state.workoutExercises[state.activeExerciseIndex],
    state.sessionHistory,
    !!state.painArea || !!saved?.score
  );
  const blank = ex.sets.filter((x) => !x.validated && !x.weight);
  return (
    <View style={{ gap: 6 }}>
      <View style={[s.spread, { flexWrap: 'wrap' }]}>
        {clean && <Link label="Remplacer" icon="stack" onPress={replace} />}
        <Link
          label={saved ? saved.area + ' · ' + saved.score + '/10' : 'Noter une gêne'}
          icon="pulse"
          color={saved?.score ? c.red : c.cool}
          onPress={() => show(true)}
        />
      </View>
      {tip && (blank.length > 0 || (tip.ready && clean)) && (
        <View style={[s.card, { paddingVertical: 12 }]}>
          <Text style={s.heading}>
            {tip.ready ? 'Progression possible' : 'Dernière charge'} ·{' '}
            {load(tip.kg, state.preferences.weightUnit)}
          </Text>
          <Text style={s.muted}>
            {tip.ready
              ? 'Toutes les séries ont atteint la cible avec un RPE de 8 ou moins. Ajuste selon ton matériel et ton ressenti.'
              : 'Même charge pour toutes les séries de la dernière séance. Renseigne ton RPE pour suivre la progression.'}
          </Text>
          {blank.length > 0 && (
            <Link
              label="Remplir les charges vides"
              onPress={() =>
                blank.forEach((x) =>
                  dispatch({
                    type: 'UPDATE_SET_FIELD',
                    payload: { setId: x.id, field: 'weight', value: String(tip.kg) },
                  })
                )
              }
            />
          )}
        </View>
      )}
      <Sheet visible={open} title="Journal des gênes" close={() => show(false)}>
        <Text style={s.heading}>{ex.name}</Text>
        {saved && (
          <Text style={s.muted}>
            Dernière note · {dateLabel(saved.date)} · {saved.area} · {saved.score}/10
          </Text>
        )}
        <Field
          value={area}
          onChangeText={select}
          placeholder="Zone, par exemple épaule droite"
          accessibilityLabel="Zone sensible"
          maxLength={60}
        />
        <Text style={s.body}>Intensité de 0 (aucune) à 10 (maximale)</Text>
        <View style={[s.row, { gap: 6, flexWrap: 'wrap' }]}>
          {Array.from({ length: 11 }, (_, i) => (
            <Button
              key={i}
              style={{ minWidth: 44, minHeight: 44, paddingHorizontal: 9 }}
              variant={score === i ? 'primary' : 'secondary'}
              label={String(i)}
              onPress={() => rate(i)}
            />
          ))}
        </View>
        <Field
          value={note}
          onChangeText={write}
          accessibilityLabel="Note"
          placeholder="Sur quel mouvement ? (facultatif)"
          maxLength={180}
        />
        <Text style={s.muted}>
          Note enregistrée immédiatement sur cet appareil, même si tu quittes la séance.
        </Text>
        <Button
          label="Enregistrer"
          disabled={score === undefined || !area.trim()}
          onPress={() => {
            if (score === undefined) return;
            dispatch({
              type: 'JOURNAL',
              payload: {
                pains: [
                  {
                    date: new Date().toISOString(),
                    exercise: ex.name,
                    area: area.trim(),
                    score,
                    note: note.trim(),
                  },
                  ...journal.pains,
                ],
              },
            });
            show(false);
            rate(undefined);
            write('');
          }}
        />
      </Sheet>
    </View>
  );
}
