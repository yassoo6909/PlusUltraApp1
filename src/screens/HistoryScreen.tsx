import { ExerciseArt } from '../components/ExerciseArt';
import { records } from '../progress';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useAppContext, WorkoutSession } from '../context/AppContext';
import { c, s } from '../theme/colors';
import { Button, Link, Row, Section, Sheet, Title } from '../components/UI';
import { Icon } from '../components/Icon';
import {
  count,
  dateLabel,
  displayWeight,
  tonnage,
  pretty,
  recent,
  rpeTrend,
  sameDate,
  total,
} from '../metrics';

function SessionDetails({ session }: { session: WorkoutSession }) {
  const unit = useAppContext().state.preferences.weightUnit;
  return (
    <>
      <View style={{ gap: 4 }}>
        <Text style={s.muted}>{session.programName}</Text>
        {session.healthStatus && (
          <Text style={[s.muted, session.healthStatus === 'failed' && { color: c.red }]}>
            {session.healthStatus === 'saved'
              ? 'Apple Santé · séance enregistrée'
              : session.healthStatus === 'pending'
                ? 'Apple Santé · envoi en cours'
                : 'Apple Santé · échec, réessaie dans Profil'}
          </Text>
        )}
        <Text style={s.muted}>
          {dateLabel(session.date)} ·{' '}
          {new Date(session.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      <View style={[s.spread, { flexWrap: 'wrap', paddingVertical: 8 }]}>
        {['Tonnage', 'Séries', 'RPE moyen'].map((label, i) => (
          <View key={label} style={{ gap: 4 }}>
            <Text style={s.muted}>{label}</Text>
            <Text style={[s.section, { color: i === 0 ? c.accent : c.text }]}>
              {
                [
                  tonnage(session.totalTonnage, unit),
                  session.totalValidatedSets,
                  session.averageRpe === null ? '—' : pretty(session.averageRpe),
                ][i]
              }
            </Text>
          </View>
        ))}
      </View>
      {session.blocks?.map((block) => (
        <Text key={block.name} style={[s.muted, { color: c.cool }]}>
          ✓ {block.name}
          {block.seconds
            ? ' · ' + Math.floor(block.seconds / 60) + ':' + String(block.seconds % 60).padStart(2, '0')
            : ''}
        </Text>
      ))}
      {session.exercises.map((ex, i) => (
        <View key={i} style={{ gap: 8 }}>
          <View style={s.divider} />
          <View style={s.row}>
            <ExerciseArt name={ex.name} group={ex.muscleGroup} size={46} />
            <Text style={[s.heading, s.fill]}>{ex.name || 'Exercice ' + (i + 1)}</Text>
          </View>
          <Text style={s.muted}>
            {count(ex.validatedSets, 'série')} · {tonnage(ex.tonnage, unit)}
            {ex.averageRpe !== null ? ' · RPE ' + pretty(ex.averageRpe) : ''}
          </Text>
          {ex.sets?.map((set, j) => (
            <View key={j} style={s.spread}>
              <Text style={s.muted}>Série {j + 1}</Text>
              <Text style={s.body}>
                {ex.hold
                  ? set.reps
                    ? set.reps + ' s'
                    : 'Maintien'
                  : (set.weight ? displayWeight(set.weight, unit) + ' ' + unit + ' × ' : '') +
                    set.reps +
                    (set.weight ? '' : ' rép.')}
              </Text>
              <Text style={s.muted}>RPE {set.rpe.replace('.', ',') || '—'}</Text>
            </View>
          ))}
        </View>
      ))}
    </>
  );
}

export function SummaryScreen() {
  const { state, dispatch, storageWarning } = useAppContext();
  const session = state.sessionHistory[0];
  const wins = session && records(state.sessionHistory).wins.get(session.id);
  const next = state.programs.find((p) => p.id === state.activeProgramId)?.days[state.cyclePosition];
  return (
    <>
      <ScrollView contentContainerStyle={s.content}>
        <View style={{ alignItems: 'center', paddingTop: 14, gap: 12 }}>
          <View style={{ padding: 18, borderRadius: 44, backgroundColor: '#1E3930' }}>
            <Icon color={c.green} name="check" size={40} />
          </View>
          <Text style={s.title} accessibilityRole="header">
            Séance terminée
          </Text>
          {!storageWarning && <Text style={s.muted}>Enregistrée dans ton historique</Text>}
        </View>
        {wins && (
          <View style={[s.card, { backgroundColor: '#43281B' }]}>
            <Text style={[s.section, { color: c.accent }]}>
              ★ {wins.length === 1 ? 'Nouveau record !' : 'Nouveaux records !'}
            </Text>
            {wins.map((w) => (
              <Text key={w} style={s.body}>
                {w}
              </Text>
            ))}
          </View>
        )}
        {session && (
          <View style={s.card}>
            <Text style={s.section}>{session.dayLabel}</Text>
            <SessionDetails session={session} />
          </View>
        )}
        {next && (
          <Row
            title={'Ensuite · ' + next.label}
            icon={next.isRestDay ? 'moon' : 'programs'}
            color={next.isRestDay ? c.cool : c.text}
          />
        )}
      </ScrollView>
      <View style={s.footer}>
        <Button
          label="Retour à l’accueil"
          onPress={() => dispatch({ type: 'NAVIGATE', payload: 'dashboard' })}
        />
      </View>
    </>
  );
}

function Progress() {
  const {
    state: { sessionHistory, preferences },
  } = useAppContext();
  const [period, choose] = useState(7);
  const sessions = recent(sessionHistory, period);
  const daily = Array.from({ length: period }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + 1 - period + i);
    return { date, value: total(sessions.filter((x) => sameDate(x.date, date))) };
  });
  const max = Math.max(1, ...daily.map((day) => day.value));
  return (
    <View style={s.card}>
      <View style={s.spread}>
        <Text style={s.heading}>Tonnage</Text>
        <View style={{ flexDirection: 'row', borderRadius: 24, backgroundColor: c.bg, padding: 3 }}>
          {[7, 30].map((days) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: period === days }}
              key={days}
              onPress={() => choose(days)}
              style={{
                paddingHorizontal: 14,
                minHeight: 40,
                justifyContent: 'center',
                backgroundColor: period === days ? c.line : 'transparent',
                borderRadius: 22,
              }}
            >
              <Text style={[s.body, { fontSize: 14, fontWeight: '600' }]}>{days} j</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Text style={[s.title, { color: c.accent }]}>{tonnage(total(sessions), preferences.weightUnit)}</Text>
      <View style={[s.row, { gap: period === 7 ? 10 : 4, alignItems: 'flex-end' }]}>
        {daily.map(({ date, value }, i) => (
          <View
            key={i}
            style={{ flex: 1, gap: 7, alignItems: 'center' }}
            accessible
            accessibilityLabel={
              date.toLocaleDateString('fr-FR') + ', ' + tonnage(value, preferences.weightUnit)
            }
          >
            <View
              style={{
                height: Math.max(3, (86 * value) / max),
                width: '100%',
                maxWidth: 24,
                borderRadius: 6,
                backgroundColor: value ? c.accent : '#505055',
              }}
            />
            {period === 7 && <Text style={s.muted}>{date.getDate()}</Text>}
          </View>
        ))}
      </View>
      {period === 30 && (
        <View style={s.spread}>
          <Text style={s.muted}>{dateLabel(daily[0].date.toISOString())}</Text>
          <Text style={s.muted}>Aujourd’hui</Text>
        </View>
      )}
      <View style={s.divider} />
      <Text style={s.body}>{count(recent(sessionHistory, 14).length, 'séance')} en 14 jours</Text>
      <Text style={s.muted}>RPE · {rpeTrend(sessionHistory)}</Text>
    </View>
  );
}

export default function HistoryScreen() {
  const { state, dispatch } = useAppContext();
  const { sessionHistory, restLog, preferences } = state;
  const [selected, select] = useState<WorkoutSession>();
  const [removeId, remove] = useState('');
  const close = () => {
    select(undefined);
    remove('');
  };
  const items = [...sessionHistory, ...restLog].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
        <Title>Historique</Title>
        <Button
          label="Ma progression"
          icon="trend"
          variant="secondary"
          onPress={() => dispatch({ type: 'NAVIGATE', payload: 'progress' })}
        />
        {sessionHistory.length ? (
          <Progress />
        ) : (
          <View style={[s.card, { alignItems: 'center', paddingVertical: 36 }]}>
            <Icon name="chart" color={c.accent} size={44} />
            <Text style={s.section}>Ta progression</Text>
            <Text style={[s.muted, { textAlign: 'center', maxWidth: 270 }]}>
              Après ta première séance, tu pourras comparer ton tonnage sur 7 et 30 jours et retrouver
              tes séries.
            </Text>
            <Button
              label="Voir mes programmes"
              variant="secondary"
              onPress={() => dispatch({ type: 'NAVIGATE', payload: 'programs' })}
            />
          </View>
        )}
        {!!items.length && (
          <>
            <Section>Journal</Section>
            <View style={s.list}>
              {items.map((item, i) => (
                <View key={item.id}>
                  {i > 0 && <View style={s.divider} />}
                  {'totalTonnage' in item ? (
                    <Row
                      icon="programs"
                      title={item.dayLabel}
                      sub={dateLabel(item.date) + ' · ' + count(item.totalValidatedSets, 'série')}
                      tail={
                        <Text style={s.action}>{tonnage(item.totalTonnage, preferences.weightUnit)}</Text>
                      }
                      onPress={() => select(item)}
                    />
                  ) : (
                    <Row
                      title={item.planned ? 'Repos prévu' : 'Repos imprévu'}
                      sub={dateLabel(item.date)}
                      icon="moon"
                      color={c.cool}
                      onPress={() => remove(item.id)}
                    />
                  )}
                </View>
              ))}
            </View>
            <Text style={s.muted}>
              {count(sessionHistory.length, 'séance')} ·{' '}
              Tonnage cumulé · {tonnage(total(sessionHistory), preferences.weightUnit)}
            </Text>
          </>
        )}
      </ScrollView>
      <Sheet
        visible={!!selected || !!removeId}
        title={
          removeId
            ? selected
              ? 'Supprimer cette séance ?'
              : 'Retirer ce repos ?'
            : (selected?.dayLabel ?? '')
        }
        close={close}
      >
        {removeId ? (
          <>
            <Text style={s.muted}>
              Cette entrée sera retirée du journal. La position dans ton cycle restera inchangée.
            </Text>
            <Button
              variant="danger"
              label="Supprimer"
              onPress={() => {
                dispatch({ type: selected ? 'DELETE_SESSION' : 'DELETE_REST_LOG', payload: removeId });
                close();
              }}
            />
            <Button variant="secondary" label="Annuler" onPress={close} />
          </>
        ) : (
          selected && (
            <>
              <SessionDetails session={sessionHistory.find((s) => s.id === selected.id) ?? selected} />
              <Link
                color={c.red}
                label="Supprimer la séance"
                icon="trash"
                onPress={() => remove(selected.id)}
              />
            </>
          )
        )}
      </Sheet>
    </>
  );
}
