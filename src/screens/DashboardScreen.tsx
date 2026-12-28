import { RoutineDetails } from '../components/RoutineDetails';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppContext } from '../context/AppContext';
import { c, s } from '../theme/colors';
import { Icon, Mark } from '../components/Icon';
import { Avatar, Button, Link, Round, Row, Section, Sheet } from '../components/UI';
import { Plate, Moon } from '../components/Plate';
import { count, dayInfo, tonnage, recent, sameDate, total } from '../metrics';
import { routineFor } from '../trainingPlan';

const recoveryURL =
  'https://www.passeportsante.net/fr/Actualites/Dossiers/DossierComplexe.aspx?doc=recuperation-musculaire';

function Week({ today }: { today: Date }) {
  const { state } = useAppContext();
  const [picked, pick] = useState<Date>();
  const monday = (today.getDay() + 6) % 7;
  const sessions = (date: Date) => state.sessionHistory.filter((x) => sameDate(x.date, date));
  const resting = (date: Date) => state.restLog.some((x) => sameDate(x.date, date));
  return (
    <View style={s.spread}>
      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, i) => {
        const date = new Date(today);
        date.setDate(today.getDate() + i - monday);
        const active = i === monday;
        const done = sessions(date).length;
        const rest = resting(date);
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            onPress={() => pick(date)}
            accessibilityLabel={
              date.toLocaleDateString('fr-FR', { dateStyle: 'full' }) +
              (done ? ', séance enregistrée' : rest ? ', repos' : '')
            }
            style={({ pressed }) => [styles.date, pressed && { opacity: 0.55 }]}
          >
            <Text style={{ color: active ? c.accent : c.muted, fontWeight: '600', fontSize: 12 }}>
              {day}
            </Text>
            <View style={[styles.day, active && { backgroundColor: c.accent }]}>
              <Text
                style={{
                  color: active ? c.ink : c.text,
                  fontSize: 16,
                  fontWeight: active ? '800' : '600',
                }}
              >
                {date.getDate()}
              </Text>
            </View>
            <View
              style={{
                width: 5,
                height: 5,
                borderRadius: 3,
                backgroundColor: done ? c.accent : rest ? c.cool : 'transparent',
              }}
            />
          </Pressable>
        );
      })}
      {picked && (
        <Sheet
          visible
          title={picked.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
          close={() => pick(undefined)}
        >
          {sessions(picked).map((item) => (
            <Row
              key={item.id}
              icon="programs"
              title={item.dayLabel}
              sub={
                count(item.totalValidatedSets, 'série') +
                ' · ' +
                tonnage(item.totalTonnage, state.preferences.weightUnit)
              }
            />
          ))}
          {resting(picked) && <Row icon="moon" title="Repos enregistré" color={c.cool} />}
          {!resting(picked) && !sessions(picked).length && (
            <Text style={s.muted}>Aucune activité enregistrée pour cette date.</Text>
          )}
        </Sheet>
      )}
    </View>
  );
}

export default function DashboardScreen() {
  const { state, dispatch } = useAppContext();
  const { cyclePosition, programs, activeProgramId, profile, sessionHistory, preferences } = state;
  const [height, setHeight] = useState(640);
  const compact = height < 640;
  const short = height < 555;
  const [narrow, setNarrow] = useState(false);
  const [options, setOptions] = useState(false);
  const today = new Date();
  const program = programs.find((p) => p.id === activeProgramId) ?? programs[0];
  const ongoing = !!state.workoutStart;
  const index = ongoing
    ? Math.max(0, program?.days.findIndex((d) => d.id === state.activeDayId) ?? 0)
    : program?.days[cyclePosition] ? cyclePosition : 0;
  const day = program?.days[index];
  const { phase, currentExercise, activeExerciseIndex, workoutExercises } = state;
  const step = phase === 'warmup' ? day?.warmup?.name
    : typeof phase === 'number' && day ? routineFor(day, state.variant).finish?.[phase]?.name
    : currentExercise.name;
  const progress = phase === 'sets'
    ? 'Exercice ' + (activeExerciseIndex + 1) + '/' + workoutExercises.length + ' · ' +
      currentExercise.sets.filter((set) => set.validated).length + '/' + currentExercise.sets.length + ' séries'
    : day?.label;
  const rest = day?.isRestDay;
  const logged = state.restLog.some((r) => sameDate(r.date, today));
  const week = recent(sessionHistory, 7);
  const go = (payload: string) => dispatch({ type: 'NAVIGATE', payload });
  const start = () => {
    if (ongoing) return go('workout');
    if (!day || !program || (!rest && !day.exercises.length)) return go('programs');
    if (rest) return setOptions(true);
    dispatch({ type: 'PREPARE', payload: { programId: program.id, dayId: day.id } });
  };
  const edit = () => {
    if (!program) return;
    dispatch({ type: 'START_EDIT_PROGRAM', payload: program.id });
    go('program-builder');
  };
  const [title, ...detail] = (day?.label || 'Programme').split(/\s+[·—]\s+/);
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      onLayout={({ nativeEvent: { layout } }) => {
        setHeight(layout.height);
        setNarrow(layout.width < 375);
      }}
      contentContainerStyle={[
        s.content,
        compact && { paddingTop: 10, gap: 12 },
        narrow && { paddingHorizontal: 14 },
      ]}
    >
      <View style={s.spread}>
        <View style={[s.row, { gap: 7 }]}>
          <Mark size={24} />
          <Text style={styles.logo}>PlusUltra</Text>
        </View>
        <Avatar profile={profile} onPress={() => go('profile')} />
      </View>
      <View style={{ gap: compact ? 6 : 12 }}>
        <View style={[s.spread, { alignItems: 'baseline', flexWrap: 'wrap' }]}>
          <Text accessibilityRole="header" style={s.title}>
            Aujourd’hui
          </Text>
          <Text style={[s.muted, { fontWeight: '500' }]}>
            {today.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
          </Text>
        </View>
        <Week today={today} />
      </View>

      <LinearGradient
        colors={rest ? ['#CEC7FF', '#ABA1F8'] : ['#FF9052', '#FF602C']}
        start={{ x: 0, y: 0.25 }}
        end={{ x: 1, y: 0.85 }}
        testID="day-card"
        style={[
          styles.hero,
          compact && { paddingVertical: 16, minHeight: 192, gap: 14 },
          narrow && { paddingHorizontal: 16 },
        ]}
      >
        <View style={[styles.art, { pointerEvents: 'none' }]} aria-hidden={true}>
          {rest ? <Moon /> : <Plate />}
        </View>
        <View style={{ gap: 5, maxWidth: '53%' }}>
          <Text style={[s.label, { color: c.ink, fontSize: narrow ? 11 : 12 }]}>
            {ongoing ? 'Séance en cours' : rest ? 'Récupération' : 'Séance du jour'}
          </Text>
          <Text
            numberOfLines={ongoing ? 3 : 2}
            style={[
              styles.session,
              (narrow || title.length > 7) && { fontSize: 31, letterSpacing: -1, lineHeight: 34 },
              title.length > 11 && { fontSize: narrow ? 22 : 26, lineHeight: narrow ? 25 : 29 },
              ongoing && { fontSize: narrow ? 21 : 24, lineHeight: narrow ? 24 : 27, letterSpacing: -0.7 },
            ]}
          >
            {ongoing ? step || title : rest ? 'Repos' : title}
          </Text>
          {detail.length > 0 && !rest && !ongoing && (
            <Text numberOfLines={1} style={{ color: c.ink, fontSize: 16, fontWeight: '600' }}>
              {detail.join(' · ')}
            </Text>
          )}
          <Text style={{ color: c.ink, fontSize: narrow ? 12 : 14, fontWeight: '500' }}>
            {ongoing ? progress : rest ? 'Repos prévu au cycle' : day ? dayInfo(day) : 'Choisis ton programme'}
          </Text>
        </View>
        <View style={[s.row, { flexWrap: 'wrap', gap: 8 }]}>
          <Button
            label={ongoing ? 'Reprendre' : rest ? 'Valider le repos' : day ? 'Démarrer' : 'Programmes'}
            variant="dark"
            icon={rest ? 'check' : 'play'}
            onPress={start}
            style={{ minHeight: 46, paddingHorizontal: narrow ? 14 : 18 }}
          />
          {!ongoing && !rest && !!day && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Options de la séance"
              onPress={() => setOptions(true)}
              style={({ pressed }) => [styles.more, pressed && { opacity: 0.6 }]}
            >
              <Icon name="more" size={20} color={c.ink} />
            </Pressable>
          )}
        </View>
      </LinearGradient>
      {logged && (
        <View style={s.row}>
          <Icon name="moon" color={c.cool} size={19} />
          <Text style={s.muted}>Repos enregistré aujourd’hui</Text>
        </View>
      )}
      {program && (
        <View style={{ gap: 6 }}>
          {!short && <Section right={!ongoing && <Link label="Modifier" onPress={edit} />}>Mon cycle</Section>}
          <View style={[s.card, short && { padding: 14, gap: 9 }]}>
            <View style={s.row}>
              <Pressable
                accessibilityRole="button"
                onPress={() => go('programs')}
                style={({ pressed }) => [s.row, s.fill, pressed && { opacity: 0.7 }]}
              >
                <View style={styles.tile}>
                  <Icon name="programs" color={c.accent} size={25} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[s.heading, { fontSize: 17 }]}>{program.name}</Text>
                  <Text style={s.muted}>
                    Jour {index + 1} sur {program.days.length}
                  </Text>
                </View>
                {!short && <Icon name="right" color={c.dim} size={16} />}
              </Pressable>
              {short && !ongoing && (
                <Round icon="edit" label="Modifier mon cycle" background={c.raised} onPress={edit} />
              )}
            </View>
            <View style={[s.row, { gap: 4 }]}>
              {program.days.map((d, i) => (
                <View
                  key={d.id}
                  style={{
                    flex: 1,
                    height: 5,
                    borderRadius: 3,
                    backgroundColor: i <= index ? (d.isRestDay ? c.cool : c.accent) : c.line,
                  }}
                />
              ))}
            </View>
            {!short && program.days.length > 1 && (
              <View style={[s.row, { gap: 8 }]}>
                <Icon
                  name={program.days[(index + 1) % program.days.length].isRestDay ? 'moon' : 'programs'}
                  color={c.cool}
                  size={16}
                />
                <Text style={[s.muted, { flex: 1 }]}>
                  Ensuite · {program.days[(index + 1) % program.days.length].label}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      <View style={s.list}>
        <Row
          icon="trend"
          title="Ma progression"
          sub="Records, muscles, poids et journal"
          onPress={() => go('progress')}
        />
      </View>
      {sessionHistory.length > 0 ? (
        <View style={{ gap: 6 }}>
          <Section right={<Link label="Historique" onPress={() => go('history')} />}>
            7 derniers jours
          </Section>
          <Pressable
            accessibilityRole="button"
            onPress={() => go('history')}
            style={({ pressed }) => [s.card, pressed && { opacity: 0.7 }]}
          >
            <View style={s.row}>
              <View style={s.fill}>
                <Text style={s.muted}>Séances</Text>
                <Text style={s.number}>{week.length}</Text>
              </View>
              <View style={{ width: 1, height: 40, backgroundColor: c.line }} />
              <View style={{ flex: 1.55, paddingLeft: 8 }}>
                <Text style={s.muted}>Tonnage</Text>
                <Text style={s.number}>{tonnage(total(week), preferences.weightUnit)}</Text>
              </View>
            </View>
            <Text style={s.muted}>Dernière séance · {sessionHistory[0].dayLabel}</Text>
          </Pressable>
        </View>
      ) : !ongoing && !rest && !logged ? (
        <View style={{ alignItems: 'center' }}>
          <Link
            icon="moon"
            label="Prendre un jour de repos"
            color={c.cool}
            onPress={() => setOptions(true)}
          />
        </View>
      ) : null}
      <Sheet
        visible={options}
        close={() => setOptions(false)}
        title={rest ? 'Jour de repos' : 'Séance du jour'}
      >
        {!rest && day && <RoutineDetails plan={day} warmup={day.warmup} guidance={program?.guidance} />}
        {rest && !!day?.focus && <Text style={s.body}>{day.focus}</Text>}
        {rest && (
          <Link
            icon="moon"
            color={c.cool}
            label="Conseils de récupération"
            onPress={() => Linking.openURL(recoveryURL)}
          />
        )}
        <Button
          label="Changer de séance"
          variant="secondary"
          onPress={() => {
            setOptions(false);
            go('programs');
          }}
        />
        <Text style={s.muted}>
          {rest
            ? 'Valider ce repos fait avancer le cycle.'
            : 'Un repos imprévu conserve ta séance pour la prochaine fois.'}
        </Text>
        <Button
          label={
            rest ? 'Valider le repos' : logged ? 'Repos déjà enregistré' : 'Prendre un jour de repos'
          }
          disabled={!rest && logged}
          icon="moon"
          onPress={() => {
            dispatch({ type: rest ? 'LOG_PLANNED_REST' : 'LOG_IMPROMPTU_REST' });
            setOptions(false);
          }}
        />
      </Sheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  logo: { color: c.text, fontWeight: '800', fontSize: 22, letterSpacing: -1 },
  date: { flex: 1, alignItems: 'center', gap: 4 },
  day: { width: 36, minHeight: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  hero: {
    borderRadius: 27,
    overflow: 'hidden',
    padding: 20,
    minHeight: 220,
    justifyContent: 'space-between',
    gap: 19,
  },
  session: { fontSize: 42, lineHeight: 46, fontWeight: '800', letterSpacing: -1.9, color: c.ink },
  art: {
    width: '62%',
    height: '116%',
    position: 'absolute',
    right: '-10%',
    top: '-1%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    width: 46,
    height: 46,
    backgroundColor: '#3B2923',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  more: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFB289',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
