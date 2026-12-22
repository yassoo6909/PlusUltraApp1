import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useAppContext } from '../context/AppContext';
import { c, s } from '../theme/colors';
import { Button, Round, Link, Sheet } from '../components/UI';
import { Icon } from '../components/Icon';
import { dayInfo } from '../metrics';
import { routineFor, Variant } from '../trainingPlan';
import { RoutineDetails } from '../components/RoutineDetails';

const areas = [
  { name: 'Épaules', x: 44, y: 53 },
  { name: 'Coudes', x: 32, y: 91 },
  { name: 'Lombaires', x: 70, y: 110 },
  { name: 'Genoux', x: 54, y: 183 },
];

function Silhouette({ selected }: { selected: string | null }) {
  return (
    <Svg width="100%" height={256} viewBox="0 0 140 260" aria-hidden={true}>
      {[1, -1].map((side) => (
        <G key={side} transform={side === 1 ? '' : 'translate(140 0) scale(-1 1)'}>
          <Path
            fill="#36363B"
            stroke="#707077"
            strokeWidth="1.1"
            d="M70 5Q55 5 57 23L62 36Q62 40 49 43Q34 46 35 64L26 90Q19 96 16 117L10 125L10 137Q14 142 19 132L22 123Q33 111 38 94L48 75L51 98Q50 112 46 123Q39 137 47 173L47 185Q40 204 48 231L43 247Q41 253 56 251L58 244L57 229Q65 209 61 189L62 177Q67 162 70 141"
          />
          <Path
            fill="none"
            stroke="#56565D"
            strokeWidth="1.3"
            d="M70 48L52 57L48 75L62 91L70 96M46 123L61 131L70 141M47 132L56 163L62 177M47 185L56 198L57 229M35 64L42 73L38 94M32 98L22 123"
          />
        </G>
      ))}
      {areas.map((area) =>
        [...new Set([area.x, 140 - area.x])].map((x) => {
          const active = selected === area.name;
          const tint = active ? c.accent : '#C9C9D0';
          return (
            <G key={area.name + x}>
              <Circle cx={x} cy={area.y} r={active ? 14 : 9} fill={tint} opacity={0.22} />
              <Circle cx={x} cy={area.y} r={active ? 6 : 3.5} fill={tint} />
            </G>
          );
        })
      )}
    </Svg>
  );
}

export default function CheckInScreen() {
  const { state, dispatch } = useAppContext();
  const { pendingDay, painArea } = state;
  const program = state.programs.find((p) => p.id === pendingDay?.programId);
  const day = program?.days.find((d) => d.id === pendingDay?.dayId);
  const [variant, select] = useState<Variant>('gym');
  const [details, showDetails] = useState(false);
  const [skip, confirmSkip] = useState(false);
  const plan = day && routineFor(day, variant);
  const alternate = day?.exercises.some((ex) => ex.alternative);
  const choices: [Variant, string][] = day?.home
    ? [
        ['gym', 'Salle'],
        ['home', 'Maison'],
      ]
    : alternate
      ? [
          ['gym', 'Rowing'],
          ['pullups', 'Tractions'],
        ]
      : [];
  const canSkip =
    day?.skippable &&
    program?.id === state.activeProgramId &&
    program?.days[state.cyclePosition]?.id === day.id;
  const back = () => dispatch({ type: 'NAVIGATE', payload: pendingDay?.from ?? 'dashboard' });
  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
        <View style={s.row}>
          <Round label="Retour" icon="left" onPress={back} />
          <View style={s.fill}>
            <Text style={s.heading}>{day?.label}</Text>
            <Text style={s.muted}>{plan && dayInfo(plan)}</Text>
          </View>
        </View>
        {!!choices.length && (
          <View style={{ gap: 6 }}>
            {alternate && <Text style={s.label}>Troisième exercice</Text>}
            <View style={[s.row, { backgroundColor: c.surface, borderRadius: 26, gap: 4, padding: 4 }]}>
              {choices.map(([id, label]) => (
                <Pressable
                  key={id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: variant === id }}
                  onPress={() => select(id)}
                  style={{
                    flex: 1,
                    borderRadius: 22,
                    minHeight: 44,
                    backgroundColor: variant === id ? c.raised : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={[s.body, { color: variant === id ? c.accent : c.muted, fontWeight: '600' }]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        <View style={s.spread}>
          <Link label="Détail de la séance" icon="stack" onPress={() => showDetails(true)} />
          {canSkip && <Link label="Passer ce jour" color={c.muted} onPress={() => confirmSkip(true)} />}
        </View>
        <View style={{ gap: 10 }}>
          <Text style={[s.label, { color: c.accent }]}>Avant la séance</Text>
          <Text style={s.title} accessibilityRole="header">
            Une zone sensible ?
          </Text>
          <Text style={s.muted}>
            Sélectionne une zone pour garder un rappel pendant la séance, ou démarre directement.
          </Text>
        </View>
        <View style={[s.card, s.row, { paddingHorizontal: 12, gap: 6 }]}>
          <View style={{ flex: 1 }}>
            <Silhouette selected={painArea} />
          </View>
          <View style={{ flex: 1.35, gap: 8 }}>
            {areas.map(({ name }) => {
              const active = painArea === name;
              return (
                <Pressable
                  key={name}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  onPress={() => dispatch({ type: 'SET_PAIN_AREA', payload: name })}
                  style={({ pressed }) => [
                    s.spread,
                    {
                      minHeight: 53,
                      paddingHorizontal: 12,
                      borderRadius: 16,
                      backgroundColor: active ? '#442A20' : c.raised,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[s.body, { flex: 1, fontWeight: '600', color: active ? c.accent : c.text }]}
                  >
                    {name}
                  </Text>
                  {active ? (
                    <Icon name="check" color={c.accent} size={18} />
                  ) : (
                    <View
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 8,
                        borderColor: c.dim,
                        borderWidth: 1.5,
                      }}
                    />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
        {!!painArea && (
          <Text style={s.muted} accessibilityLiveRegion="polite">
            Rappel activé · {painArea}. Touche à nouveau la zone pour l’annuler.
          </Text>
        )}
      </ScrollView>
      <Sheet title={day?.label ?? 'Séance'} visible={details} close={() => showDetails(false)}>
        {day && plan && <RoutineDetails plan={plan} warmup={day.warmup} guidance={program?.guidance} />}
      </Sheet>
      <Sheet title="Passer cette séance ?" visible={skip} close={() => confirmSkip(false)}>
        <Text style={s.body}>
          Ton cycle passera au jour suivant sans enregistrer de séance ni de repos.
        </Text>
        <Button
          label="Passer au jour suivant"
          onPress={() => {
            if (canSkip) dispatch({ type: 'ADVANCE_CYCLE' });
            dispatch({ type: 'NAVIGATE', payload: 'dashboard' });
          }}
        />
        <Button label="Annuler" variant="secondary" onPress={() => confirmSkip(false)} />
      </Sheet>
      <View style={[s.footer, s.detailFooter]}>
        <Button
          label="Lancer la séance"
          icon="play"
          onPress={() => {
            if (!pendingDay || !day?.exercises.length) return back();
            dispatch({ type: 'LOAD_WORKOUT_DAY', payload: { ...pendingDay, variant } });
          }}
        />
      </View>
    </>
  );
}
