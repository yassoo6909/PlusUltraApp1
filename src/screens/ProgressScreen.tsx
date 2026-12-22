import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import Svg, { G, Path, Circle } from 'react-native-svg';
import { useAppContext } from '../context/AppContext';
import { dayKey, records, weeklyVolume } from '../progress';
import { strengthReport, tiers } from '../strengthReport';
import { count, dateLabel, load } from '../metrics';
import { c, s } from '../theme/colors';
import { Button, Link, Round, Section, Sheet } from '../components/UI';
import BodyJournal from '../components/BodyJournal';

const parts = [
  ['Épaules', 'M46 34 Q22 34 22 58 L31 55 L43 42Z'],
  ['Biceps', 'M23 60L32 57Q31 75 17 85L15 79Z'],
  ['Pectoraux', 'M46 38L59 42V63 Q45 69 34 57Z'],
  ['Abdos', 'M45 67L59 66V108L48 96Z'],
  ['Jambes', 'M39 106L58 115L53 154L42 157Q33 135 39 106Z'],
  ['Jambes', 'M41 164L52 162L48 202L41 200Z'],
];
const back = [
  parts[0],
  ['Triceps', parts[1][1]],
  ['Dos', 'M47 36L59 29V96L47 91L41 69L33 56Z'],
  ['Fessiers', 'M42 96L59 99V115Q47 125 36 113Z'],
  ['Jambes', 'M36 116L57 122L53 155L42 158Z'],
  parts[5],
];
function MuscleMap() {
  const { sessionHistory } = useAppContext().state;
  const totals = weeklyVolume(sessionHistory);
  const max = Math.max(1, ...Object.values(totals));
  const color = (key: string) =>
    !totals[key]
      ? '#39393F'
      : totals[key] / max > 0.7
        ? c.accent
        : totals[key] / max > 0.35
          ? '#D15C37'
          : '#81442F';
  return (
    <View style={s.card}>
      <Text style={s.section}>Volume musculaire</Text>
      <Text style={s.muted}>
        7 derniers jours · séries validées par groupe principal. L’orange le plus vif indique le volume
        le plus élevé.
      </Text>
      <Svg width="100%" height={220} viewBox="0 0 270 220">
        {[parts, back].map((regions, i) => (
          <G key={i} transform={'translate(' + (i * 140 + 5) + ' 0)'}>
            <Circle cx={60} cy={15} r={13} fill="#515159" />
            {[false, true].map((mirror) => (
              <G
                key={String(mirror)}
                transform={mirror ? 'translate(120 0) scale(-1 1)' : 'translate(0 0)'}
              >
                <Path
                  fill="#303036"
                  d="M60 22H53L51 30L30 37L21 48L14 76L6 104L1 116L9 121L17 106L27 88L35 68L42 92L34 111L39 156L36 179L40 201L33 213H49L55 161L60 126Z"
                />
                {regions.map(([name, d], j) => (
                  <Path key={j} d={d} fill={color(name)} />
                ))}
              </G>
            ))}
          </G>
        ))}
      </Svg>
      {Object.entries(totals)
        .sort((a, b) => b[1] - a[1])
        .map(([k, n]) => (
          <View key={k} style={s.row}>
            <Text style={[s.body, { width: 96 }]}>{k}</Text>
            <View style={{ flex: 1, height: 7, borderRadius: 6, backgroundColor: c.raised }}>
              <View
                style={{
                  width: `${(100 * n) / max}%`,
                  height: 7,
                  borderRadius: 6,
                  backgroundColor: color(k),
                }}
              />
            </View>
            <Text style={s.action}>{n}</Text>
          </View>
        ))}
      {!Object.keys(totals).length && (
        <Text style={s.body}>Les muscles se coloreront après ta prochaine séance.</Text>
      )}
    </View>
  );
}
function Calendar() {
  const { sessionHistory, restLog } = useAppContext().state;
  const today = new Date();
  const [chosen, pick] = useState(dayKey(today));
  const entries = new Map<string, string[]>(),
    rests = new Set(restLog.map((r) => dayKey(new Date(r.date))));
  sessionHistory.forEach((h) => {
    const k = dayKey(new Date(h.date));
    entries.set(k, [
      ...(entries.get(k) ?? []),
      h.dayLabel + ' · ' + count(h.totalValidatedSets, 'série'),
    ]);
  });
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7) - 11 * 7);
  return (
    <View style={s.card}>
      <Text style={s.section}>12 semaines</Text>
      <Text style={s.muted}>{dateLabel(monday.toISOString())} → aujourd’hui</Text>
      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, i) => (
        <View key={i} style={[s.row, { gap: 4 }]}>
          <Text style={[s.muted, { width: 17 }]}>{day}</Text>
          {Array.from({ length: 12 }, (_, w) => {
            const date = new Date(monday);
            date.setDate(date.getDate() + w * 7 + i);
            const k = dayKey(date),
              n = entries.get(k)?.length ?? 0;
            return (
              <Pressable
                key={k}
                accessibilityRole="button"
                accessibilityLabel={dateLabel(date.toISOString()) + ' · ' + count(n, 'séance')}
                disabled={date > today}
                onPress={() => pick(k)}
                style={{
                  flex: 1,
                  aspectRatio: 1,
                  borderRadius: 5,
                  borderWidth: 1.5,
                  borderColor: k === chosen ? c.text : 'transparent',
                  backgroundColor:
                    date > today ? 'transparent' : n ? c.accent : rests.has(k) ? c.cool : c.line,
                }}
              />
            );
          })}
        </View>
      ))}
      <View style={s.row}>
        <Text style={s.action}>■ Séance</Text>
        <Text style={[s.body, { color: c.cool }]}>■ Repos</Text>
      </View>
      <Text style={s.heading}>{dateLabel(chosen + 'T12:00:00')}</Text>
      <Text style={s.body}>
        {entries.get(chosen)?.join('\n') ?? (rests.has(chosen) ? 'Repos enregistré' : 'Aucune séance')}
      </Text>
    </View>
  );
}
function Achievements() {
  const { state, dispatch } = useAppContext();
  const { profile, sessionHistory } = state;
  const { best } = records(sessionHistory);
  const { results, level } = strengthReport(
    sessionHistory,
    profile.referenceGroup,
    profile.bodyWeightKg
  );
  const ranks = ['Bronze', 'Argent', 'Or', 'Platine', 'Élite'];
  const [selected, select] = useState<number>();
  const item = selected === undefined ? undefined : best[selected];
  return (
    <>
      <View style={[s.card, { backgroundColor: '#342219' }]}>
        <Text style={[s.label, { color: c.accent }]}>Rang · 90 derniers jours</Text>
        <Text style={s.title}>{level ? ranks[tiers.indexOf(level)] : 'À déterminer'}</Text>
        <Text style={s.body}>
          {level
            ? 'Niveau ' + level.toLowerCase() + ' · médiane de ' + results.length + ' exercices'
            : 'Trois exercices comparables sont nécessaires (' +
              results.length +
              '/3). Vérifie ton groupe et ton poids dans Profil.'}
        </Text>
        <View style={[s.row, { gap: 4 }]}>
          {ranks.map((r, i) => (
            <View
              key={r}
              style={{
                flex: 1,
                backgroundColor: level && i <= tiers.indexOf(level) ? c.accent : '#695046',
                height: 6,
                borderRadius: 4,
              }}
            />
          ))}
        </View>
        <Text style={s.muted}>{ranks.join(' · ')}</Text>
        {results.map((r) => (
          <Text key={r.id} style={s.body}>
            {r.name} · {ranks[r.tier]}
          </Text>
        ))}
        <Link
          label="Voir mon profil"
          onPress={() => dispatch({ type: 'NAVIGATE', payload: 'profile' })}
        />
      </View>
      <Section>Records personnels</Section>
      <Text style={s.muted}>
        Meilleure charge et répétitions à cette charge. Touche un exercice pour voir le détail par poids.
      </Text>
      {!best.length && <Text style={s.body}>Ta première série enregistrée servira de référence.</Text>}
      {best.map((b, i) => (
        <Pressable accessibilityRole="button" key={i} onPress={() => select(i)} style={s.card}>
          <Text style={s.heading}>{b.name}</Text>
          {!!b.grip && <Text style={s.muted}>{b.grip}</Text>}
          <View style={s.spread}>
            <Text style={s.action}>
              {b.kg
                ? load(b.kg, state.preferences.weightUnit) + ' × ' + b.reps
                : count(b.reps, 'répétition')}
            </Text>
            <Text style={s.muted}>{dateLabel(b.date)}</Text>
          </View>
        </Pressable>
      ))}
      <Sheet visible={!!item} title={item?.name ?? ''} close={() => select(undefined)}>
        {item &&
          [...item.byLoad]
            .sort((a, b) => b[0] - a[0])
            .map(([kg, reps]) => (
              <View key={kg} style={s.spread}>
                <Text style={s.body}>{kg ? load(kg, state.preferences.weightUnit) : 'Sans charge'}</Text>
                <Text style={s.action}>{count(reps, 'répétition')}</Text>
              </View>
            ))}
      </Sheet>
    </>
  );
}
function PainList() {
  const {
    state: { journal },
    dispatch,
  } = useAppContext();
  const [filter, set] = useState('');
  const [remove, ask] = useState('');
  return (
    <>
      <Section>Journal des gênes</Section>
      <Text style={s.muted}>
        Utilise « Noter une gêne » pendant un exercice pour suivre son évolution, y compris les jours
        sans gêne (0/10).
      </Text>
      {filter ? <Link label="Tous les exercices" onPress={() => set('')} /> : null}
      {journal.pains
        .filter((p) => !filter || p.exercise === filter)
        .map((p) => (
          <View key={p.date} style={s.card}>
            <Text style={s.muted}>{dateLabel(p.date)}</Text>
            <Link label={p.exercise} onPress={() => set(p.exercise)} />
            <Text style={s.heading}>
              {p.area} · {p.score}/10
            </Text>
            <View style={[s.row, { gap: 4 }]}>
              {Array.from({ length: 10 }, (_, i) => (
                <View
                  key={i}
                  style={{
                    height: 6,
                    borderRadius: 4,
                    flex: 1,
                    backgroundColor: i < p.score ? c.red : c.line,
                  }}
                />
              ))}
            </View>
            {!!p.note && <Text style={s.body}>{p.note}</Text>}
            {remove === p.date ? (
              <>
                <Button
                  variant="danger"
                  label="Confirmer la suppression"
                  onPress={() => {
                    dispatch({
                      type: 'JOURNAL',
                      payload: { pains: journal.pains.filter((x) => x.date !== p.date) },
                    });
                    set('');
                    ask('');
                  }}
                />
                <Link label="Annuler" onPress={() => ask('')} />
              </>
            ) : (
              <Link label="Supprimer" color={c.red} onPress={() => ask(p.date)} />
            )}
          </View>
        ))}
    </>
  );
}
export default function ProgressScreen() {
  const { dispatch } = useAppContext();
  const [tab, choose] = useState(0);
  return (
    <View style={s.fill}>
      <View style={[s.row, { padding: 16 }]}>
        <Round
          label="Accueil"
          icon="left"
          onPress={() => dispatch({ type: 'NAVIGATE', payload: 'dashboard' })}
        />
        <Text style={s.title}>Progression</Text>
      </View>
      <View style={[s.row, { paddingHorizontal: 16, gap: 6 }]}>
        {['Activité', 'Records', 'Corps', 'Gênes'].map((name, i) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: i === tab }}
            key={i}
            onPress={() => choose(i)}
            style={{
              flex: 1,
              paddingVertical: 13,
              backgroundColor: i === tab ? c.accent : c.surface,
              borderRadius: 22,
            }}
          >
            <Text style={{ textAlign: 'center', fontWeight: '600', color: i === tab ? c.ink : c.text }}>
              {name}
            </Text>
          </Pressable>
        ))}
      </View>
      <ScrollView key={tab} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {tab === 0 ? (
          <>
            <Calendar />
            <MuscleMap />
          </>
        ) : tab === 1 ? (
          <Achievements />
        ) : tab === 2 ? (
          <BodyJournal />
        ) : (
          <PainList />
        )}
      </ScrollView>
    </View>
  );
}
