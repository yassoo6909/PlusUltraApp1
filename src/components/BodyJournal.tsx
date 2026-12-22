import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';
import Svg, { Polyline, Circle } from 'react-native-svg';
import * as Picker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useAppContext } from '../context/AppContext';
import { averageWeek, dayKey, type Measure } from '../progress';
import { load, dateLabel, displayWeight, num, pretty, storeWeight } from '../metrics';
import { c, s } from '../theme/colors';
import { Button, Field, Link, Section, Sheet } from './UI';

const label = (date: string) => dateLabel(date + 'T12:00:00');
const fields = { waist: 'Taille', arm: 'Bras', chest: 'Poitrine' } as const;
const dimensions = Object.keys(fields) as (keyof typeof fields)[];
function Trend({ data }: { data: Measure[] }) {
  const values = data
    .filter((m) => m.kg)
    .slice(0, 30)
    .reverse();
  if (values.length < 2) return <Text style={s.muted}>La courbe apparaîtra à la deuxième pesée.</Text>;
  const weights = values.map((m) => m.kg!),
    low = Math.min(...weights),
    high = Math.max(...weights);
  const start = Date.parse(values[0].date),
    end = Date.parse(values[values.length - 1].date);
  const points = values.map((v) => [
    6 + ((Date.parse(v.date) - start) * 288) / (end - start),
    high === low ? 50 : 90 - (80 * (v.kg! - low)) / (high - low),
  ]);
  return (
    <>
      <Svg width="100%" height={108} viewBox="0 0 300 100">
        <Polyline
          fill="none"
          stroke={c.accent}
          strokeWidth={3}
          points={points.map((p) => p.join(',')).join(' ')}
        />
        {points.map(([x, y], i) => (
          <Circle key={i} cx={x} cy={y} r={4} fill={c.accent} />
        ))}
      </Svg>
      <View style={s.spread}>
        <Text style={s.muted}>{label(values[0].date)}</Text>
        <Text style={s.muted}>{label(values[values.length - 1].date)}</Text>
      </View>
    </>
  );
}
export default function BodyJournal() {
  const {
    state: { journal, preferences },
    dispatch,
  } = useAppContext();
  const { measures, goal } = journal,
    unit = preferences.weightUnit;
  const [open, show] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState('');
  const [date, setDate] = useState('');
  const [adding, newEntry] = useState(false);
  const [photo, setPhoto] = useState<string>();
  const [data, set] = useState({ kg: '', waist: '', arm: '', chest: '', goal: '' });
  const [first, choose] = useState('');
  const [remove, ask] = useState(false);
  const samples = measures.filter((m) => m.kg),
    photos = measures.filter((m) => m.photo);
  const before = photos.slice(1).find((m) => m.date === first) ?? photos[photos.length - 1];
  const average = averageWeek(measures),
    latest = samples[0]?.kg;
  const asText = (v?: number) => (v ? displayWeight(String(v), unit) : '');
  function edit(day: string) {
    const row = measures.find((x) => x.date === day);
    newEntry(!row);
    setDate(day);
    setPhoto(row?.photo);
    set({
      kg: asText(row?.kg),
      goal: asText(goal),
      waist: String(row?.waist ?? ''),
      arm: String(row?.arm ?? ''),
      chest: String(row?.chest ?? ''),
    });
    ask(false);
    warn('');
    show(true);
  }
  async function pick() {
    warn('');
    wait(true);
    try {
      const result = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'] });
      if (result.canceled) return;
      const asset = result.assets[0];
      const image = await ImageManipulator.manipulate(asset.uri)
        .resize(asset.width > asset.height ? { width: 480 } : { height: 480 })
        .renderAsync();
      const output = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.65, base64: true });
      if (!output.base64) throw Error();
      const uri = 'data:image/jpeg;base64,' + output.base64;
      const size = photos.filter((m) => m.date !== date).reduce((n, m) => n + (m.photo?.length ?? 0), 0);
      if (size + uri.length > 650000)
        return warn('Espace photo rempli. Retire une ancienne photo avant d’en ajouter une.');
      setPhoto(uri);
    } catch {
      warn('Photo illisible. Essaie une autre image.');
    } finally {
      wait(false);
    }
  }
  function save() {
    const day = new Date(date + 'T12:00:00');
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(day.getTime()) ||
      dayKey(day) !== date ||
      date > dayKey(new Date())
    )
      return warn('Indique une date valide jusqu’à aujourd’hui au format AAAA-MM-JJ.');
    if (adding && measures.some((x) => x.date === date))
      return warn('Cette date existe déjà. Modifie la mesure dans la liste.');
    if (
      Object.values(data).some((v) => v && (!/^\d+([.,]\d+)?$/.test(v) || num(v) <= 0 || num(v) > 1500))
    )
      return warn('Utilise des nombres positifs avec une virgule si nécessaire.');
    const row: Measure = { date, photo, kg: data.kg ? num(storeWeight(data.kg, unit)) : undefined };
    for (const k of dimensions) if (data[k]) row[k] = num(data[k]);
    const updated = measures.filter((x) => x.date !== date);
    if (row.kg || photo || dimensions.some((k) => row[k])) updated.push(row);
    else if (updated.length !== measures.length)
      return warn('Pour effacer cette entrée, utilise « Supprimer la mesure ».');
    dispatch({
      type: 'JOURNAL',
      payload: {
        measures: updated.sort((a, b) => b.date.localeCompare(a.date)),
        goal: data.goal ? num(storeWeight(data.goal, unit)) : undefined,
      },
    });
    show(false);
  }
  return (
    <>
      <View style={s.card}>
        <Text style={s.label}>Suivi de sèche · dernière pesée</Text>
        <Text style={s.title}>{latest ? load(latest, unit) : 'Aucune pesée'}</Text>
        <Text style={s.body}>Moyenne sur 7 jours · {average ? load(average, unit) : '—'}</Text>
        <Text style={s.muted}>
          Objectif · {goal ? load(goal, unit) : 'À définir'}
          {goal && latest ? ' · Écart ' + load(Math.abs(latest - goal), unit) : ''}
        </Text>
        <Trend data={measures} />
        {samples.length > 0 && <Text style={s.muted}>Dernière mesure · {label(samples[0].date)}</Text>}
        <Button
          label="Mesure du jour et objectif"
          icon="plus"
          onPress={() => edit(dayKey(new Date()))}
        />
      </View>
      <Section>Avant / après</Section>
      {photos.length ? (
        <View style={s.card}>
          <View style={s.row}>
            {(photos.length > 1 ? [before, photos[0]] : photos).map((m) => (
              <View key={m.date} style={{ flex: 1, gap: 6 }}>
                <Image
                  source={{ uri: m.photo }}
                  accessibilityLabel={'Photo du ' + label(m.date)}
                  resizeMode="contain"
                  style={{ width: '100%', aspectRatio: 0.78, borderRadius: 12, backgroundColor: c.bg }}
                />
                <Text style={s.muted}>{label(m.date)}</Text>
              </View>
            ))}
          </View>
          {photos.length > 2 && (
            <Link
              label="Changer la photo de départ"
              onPress={() =>
                choose(
                  photos[photos.indexOf(before) === photos.length - 1 ? 1 : photos.indexOf(before) + 1]
                    .date
                )
              }
            />
          )}
          {photos.length > 1 &&
            dimensions.map((k) =>
              before[k] && photos[0][k] ? (
                <Text key={k} style={s.body}>
                  {fields[k]} · {pretty(before[k])} → {pretty(photos[0][k]!)} cm
                </Text>
              ) : null
            )}
        </View>
      ) : (
        <Text style={s.muted}>Ajoute une photo à deux dates différentes pour les comparer ici.</Text>
      )}
      <Section>Mensurations</Section>
      <Link
        icon="calendar"
        label="Ajouter une mesure passée"
        onPress={() => {
          edit('');
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          setDate(dayKey(yesterday));
        }}
      />
      {measures.length === 0 && (
        <Text style={s.muted}>Suis tes tours de taille, de bras et de poitrine.</Text>
      )}
      {measures.map((row) => (
        <View key={row.date} style={s.card}>
          <View style={s.spread}>
            <Text style={s.heading}>{label(row.date)}</Text>
            <Link label="Modifier" onPress={() => edit(row.date)} />
          </View>
          <Text style={s.body}>
            {[
              row.kg && load(row.kg, unit),
              ...dimensions.map((k) => row[k] && fields[k] + ' ' + pretty(row[k]) + ' cm'),
              row.photo && 'Photo',
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
      ))}
      <Sheet visible={open} title={adding ? 'Nouvelle mesure' : label(date)} close={() => show(false)}>
        {adding && (
          <>
            <Text style={s.body}>Date (AAAA-MM-JJ)</Text>
            <Field
              accessibilityLabel="Date de mesure"
              placeholder="AAAA-MM-JJ"
              maxLength={10}
              value={date}
              onChangeText={setDate}
            />
          </>
        )}
        {(['kg', 'goal', ...dimensions] as const).map((k) => {
          const title =
            k === 'kg'
              ? 'Poids (' + unit + ')'
              : k === 'goal'
                ? 'Objectif global (' + unit + ')'
                : fields[k] + ' (cm)';
          return (
            <View style={s.spread} key={k}>
              <Text style={[s.body, { flex: 1 }]}>{title}</Text>
              <Field
                keyboardType="decimal-pad"
                maxLength={7}
                style={{ width: 110 }}
                placeholder="—"
                accessibilityLabel={title}
                value={data[k]}
                onChangeText={(v) => set({ ...data, [k]: v })}
              />
            </View>
          );
        })}
        <Text style={s.muted}>
          Photos réduites et journal conservés sur cet appareil. Le poids de référence du profil reste
          indépendant.
        </Text>
        {photo && (
          <>
            <Image source={{ uri: photo }} style={{ width: 105, height: 130, borderRadius: 10 }} />
            <Link color={c.red} label="Retirer la photo" onPress={() => setPhoto(undefined)} />
          </>
        )}
        <Button
          variant="secondary"
          disabled={busy}
          label={busy ? 'Préparation…' : photo ? 'Changer la photo' : 'Ajouter une photo'}
          onPress={pick}
        />
        {!!error && <Text style={{ color: c.red }}>{error}</Text>}
        <Button label="Enregistrer" disabled={busy} onPress={save} />
        {!adding && measures.some((x) => x.date === date) && (
          <Button
            disabled={busy}
            variant="danger"
            label={remove ? 'Confirmer la suppression' : 'Supprimer la mesure'}
            onPress={() => {
              if (!remove) return ask(true);
              dispatch({
                type: 'JOURNAL',
                payload: { measures: measures.filter((m) => m.date !== date) },
              });
              show(false);
            }}
          />
        )}
      </Sheet>
    </>
  );
}
