import React, { useMemo, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { useAppContext, type UserProfile } from '../context/AppContext';
import { displayWeight, storeWeight, load, num, count } from '../metrics';
import {
  beltThresholds,
  supportsBelt,
  byReps,
  perHand,
  standards,
  type ReferenceGroup,
} from '../standards';
import { strengthReport, tiers, minMovements, windowDays } from '../strengthReport';
import { library } from '../exerciseLibrary';
import { c, s } from '../theme/colors';
import { Button, Field, Row, Sheet, Link } from './UI';

function Choices({
  values,
  selected,
  onChange,
}: {
  values: string[];
  selected?: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={[s.row, { gap: 4, padding: 4, backgroundColor: c.bg, borderRadius: 18 }]}>
      {values.map((name) => (
        <Pressable
          key={name}
          accessibilityRole="radio"
          accessibilityState={{ checked: name === selected }}
          accessibilityLabel={name}
          onPress={() => onChange(name)}
          style={{
            flex: 1,
            minHeight: 44,
            backgroundColor: name === selected ? c.raised : 'transparent',
            borderRadius: 15,
            justifyContent: 'center',
          }}
        >
          <Text
            style={{
              textAlign: 'center',
              color: name === selected ? c.accent : c.muted,
              fontSize: 14,
              fontWeight: '600',
            }}
          >
            {name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const groupNames = { men: 'Hommes', women: 'Femmes' };
const manualOptions: NonNullable<UserProfile['level']>[] = ['Débutant', 'Intermédiaire', 'Avancé'];
const referenceUrl = 'https://strengthlevel.com/strength-standards';

export function StrengthLevel() {
  const {
    state: { profile, sessionHistory },
  } = useAppContext();
  const [open, setOpen] = useState(false);
  const report = useMemo(
    () => strengthReport(sessionHistory, profile.referenceGroup, profile.bodyWeightKg),
    [sessionHistory, profile.referenceGroup, profile.bodyWeightKg]
  );
  const manual = profile.levelMode === 'manual';
  const ready = profile.referenceGroup && profile.bodyWeightKg;
  const summary = manual
    ? profile.level
    : !ready
      ? 'À configurer'
      : (report.level ?? report.results.length + ' / ' + minMovements + ' exercices');
  return (
    <>
      <Row
        icon="trend"
        title="Niveau"
        sub={manual ? 'Manuel' : 'Automatique'}
        tail={<Text style={[s.muted, { color: manual ? c.muted : c.accent }]}>{summary}</Text>}
        onPress={() => setOpen(true)}
      />
      {open && <LevelSheet close={() => setOpen(false)} />}
    </>
  );
}

function LevelSheet({ close }: { close: () => void }) {
  const {
    state: { profile, sessionHistory, preferences },
    dispatch,
  } = useAppContext();
  const unit = preferences.weightUnit;
  const [manual, setManual] = useState(profile.levelMode === 'manual');
  const [level, setLevel] = useState(profile.level);
  const [group, setGroup] = useState<ReferenceGroup | undefined>(profile.referenceGroup);
  const original = profile.bodyWeightKg ? displayWeight(String(profile.bodyWeightKg), unit) : '';
  const [weight, setWeight] = useState(original);
  const kg = weight === original ? profile.bodyWeightKg : num(storeWeight(weight, unit));
  const validWeight = !!kg && Number.isFinite(kg) && kg > 0;
  const ready = validWeight && !!group;
  const { results, level: estimate } = useMemo(
    () => strengthReport(sessionHistory, group, kg),
    [sessionHistory, group, kg]
  );
  const [detail, showDetail] = useState(false);
  const [list, showList] = useState(false);
  const save = () => {
    const payload: Partial<UserProfile> = manual
      ? { levelMode: 'manual', level }
      : { levelMode: 'automatic', referenceGroup: group, bodyWeightKg: kg };
    dispatch({ type: 'UPDATE_PROFILE', payload });
    close();
  };
  return (
    <Sheet
      title="Niveau de force"
      visible
      close={close}
      footer={
        <Button label="Enregistrer" icon="check" onPress={save} disabled={manual ? !level : !ready} />
      }
    >
      <Choices
        values={['Automatique', 'Manuel']}
        selected={manual ? 'Manuel' : 'Automatique'}
        onChange={(v) => setManual(v === 'Manuel')}
      />
      {manual ? (
        <>
          <Text style={s.muted}>
            Tu choisis ton niveau. Il restera fixe jusqu’à ta prochaine modification.
          </Text>
          {manualOptions.map((option) => (
            <Button
              key={option}
              label={option}
              variant={option === level ? 'primary' : 'secondary'}
              icon={option === level ? 'check' : undefined}
              onPress={() => setLevel(option)}
            />
          ))}
        </>
      ) : (
        <>
          <View style={{ gap: 7 }}>
            <Text style={s.label}>Groupe de comparaison</Text>
            <Choices
              values={['Hommes', 'Femmes']}
              selected={group && groupNames[group]}
              onChange={(v) => setGroup(v === 'Hommes' ? 'men' : 'women')}
            />
          </View>
          <View style={s.spread}>
            <Text style={s.body}>Poids du corps ({unit})</Text>
            <Field
              style={{ width: 114, textAlign: 'center' }}
              placeholder={unit === 'kg' ? 'Ex. 80' : 'Ex. 176'}
              keyboardType="decimal-pad"
              accessibilityLabel={'Poids du corps en ' + unit}
              value={weight}
              onChangeText={(v) => {
                if (/^\d{0,3}([.,]\d{0,2})?$/.test(v)) setWeight(v);
              }}
            />
          </View>
          <View style={[s.card, { backgroundColor: c.bg, padding: 15, gap: 9 }]}>
            <Text style={s.label}>Niveau global · {windowDays} derniers jours</Text>
            {ready ? (
              <>
                <Text style={[s.section, { color: c.accent }]}>
                  {estimate ?? results.length + ' / ' + minMovements + ' exercices'}
                </Text>
                {!estimate && (
                  <View style={[s.row, { gap: 5 }]}>
                    {Array.from({ length: minMovements }, (_, i) => (
                      <View
                        key={i}
                        style={{
                          flex: 1,
                          height: 5,
                          borderRadius: 4,
                          backgroundColor: i < results.length ? c.accent : c.line,
                        }}
                      />
                    ))}
                  </View>
                )}
                <Text style={s.muted}>
                  {estimate
                    ? count(results.length, 'exercice') + ' pris en compte.'
                    : 'Encore ' +
                      count(minMovements - results.length, 'exercice') +
                      ' ' +
                      (minMovements - results.length === 1 ? 'distinct' : 'distincts') +
                      ' à enregistrer avec une série comparable.'}
                </Text>
              </>
            ) : (
              <Text style={s.muted}>
                Choisis un groupe et renseigne ton poids pour comparer tes séries aux repères de
                musculation.
              </Text>
            )}
          </View>
          {results.map(({ id, name, best, reference, tier, mode, reps, load: entered }) => {
            const value = (n: number) =>
              mode === 'reps' ? n + ' rép.' : (mode === 'belt' && n > 0 ? '+' : '') + load(n, unit);
            return (
              <View key={id} style={{ gap: 4 }}>
                <Text style={[s.body, { fontWeight: '600' }]}>{name}</Text>
                {mode !== 'reps' && (
                  <Text style={s.muted}>
                    {mode === 'belt' ? 'Lest enregistré' : 'Série retenue'} · {value(entered)} × {reps}
                  </Text>
                )}
                <Text style={s.action}>
                  {tiers[tier]} · {value(best)}
                  {mode !== 'reps' ? (reps > 1 ? ' estimés sur 1 rép.' : ' sur 1 rép.') : ''}
                </Text>
                <Text style={s.muted}>
                  Repère intermédiaire · {value(reference)}
                  {perHand(id) ? ' par haltère' : ''}
                </Text>
              </View>
            );
          })}
          <View>
            <Text style={s.muted}>
              Avec charge, valide une série de 1 à 10 répétitions. Note le poids par haltère ou le lest
              ajouté pour les tractions et les dips. Sans lest, les répétitions suffisent.
            </Text>
            <Link
              icon={list ? 'down' : 'right'}
              label={'Exercices comparables (' + Object.keys(standards).length + ')'}
              onPress={() => showList(!list)}
            />
            {list && <ReferenceList group={group} kg={kg} />}
            <Link
              icon={detail ? 'down' : 'right'}
              label="Comment le niveau est calculé"
              onPress={() => showDetail(!detail)}
            />
            {detail && (
              <View style={{ gap: 8 }}>
                <Text style={s.muted}>
                  Les repères de Strength Level proviennent de sa communauté de musculation. Ils ne
                  représentent pas tous les sportifs. Le calcul se fait sur cet appareil, sans ajustement
                  par âge.
                </Text>
                <Text style={s.muted}>
                  PlusUltra retient la meilleure série validée par mouvement sur {windowDays} jours. Pour
                  2 à 10 répétitions, le maximum estimé sur une répétition vaut la charge × (1 +
                  répétitions / 30), selon la formule d’Epley. Pour une répétition, on garde la charge
                  réelle. Le résultat est rapporté à ton poids actuel. Sans lest, seules les répétitions
                  comptent.
                </Text>
                <Text style={s.muted}>
                  Pour les tractions et dips lestés, le calcul inclut le poids du corps puis le soustrait
                  du maximum estimé. Les seuils de lest sont interpolés entre les poids de référence
                  (hommes de 50 à 140 kg, femmes de 40 à 120 kg). Un mouvement compte une seule fois,
                  avec ou sans lest.
                </Text>
                <Text style={s.muted}>
                  Le niveau global est la médiane des niveaux d’au moins {minMovements} mouvements
                  différents, arrondie au palier inférieur. Les paliers vont de débutant à élite. Une
                  série arrêtée avant ton maximum peut sous-estimer ta force.
                </Text>
                <Link
                  label="Consulter Strength Level"
                  icon="arrow"
                  onPress={() => Linking.openURL(referenceUrl)}
                />
              </View>
            )}
          </View>
        </>
      )}
    </Sheet>
  );
}

function ReferenceList({ group, kg }: { group?: ReferenceGroup; kg?: number }) {
  const {
    state: {
      preferences: { weightUnit },
    },
  } = useAppContext();
  return (
    <View style={{ gap: 10 }}>
      <Text style={s.muted}>
        Retrouve ces exercices avec le filtre « Niveau » de la bibliothèque. Sélectionne un nom pour
        ouvrir son barème.
      </Text>
      {library
        .filter((m) => m.standard)
        .map((m) => {
          const id = m.standard!;
          const rep = byReps(id);
          const ratio = group ? standards[id][group][1] : undefined;
          const belt = group && kg && supportsBelt(id) ? beltThresholds(id, group, kg)?.[1] : undefined;
          const reference =
            ratio && (rep || kg)
              ? rep
                ? ratio + ' rép.'
                : load(ratio * kg!, weightUnit) + (perHand(id) ? ' par haltère' : '')
              : null;
          return (
            <Pressable
              key={id}
              accessibilityRole="link"
              onPress={() => Linking.openURL(referenceUrl + '/' + id + '/kg')}
              style={{ gap: 2, paddingVertical: 5 }}
            >
              <Text style={s.body}>{m.name} ↗</Text>
              {!!reference && (
                <Text style={s.muted}>
                  Intermédiaire · {reference}
                  {belt !== undefined
                    ? ' ou ' + (belt > 0 ? '+' : '') + load(belt, weightUnit) + ' sur 1 rép.'
                    : ''}
                </Text>
              )}
            </Pressable>
          );
        })}
    </View>
  );
}
