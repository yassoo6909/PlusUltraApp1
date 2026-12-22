import { ExerciseArt } from './ExerciseArt';
import React, { useState } from 'react';
import { FlatList, Keyboard, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { groups, searchLibrary, type Movement } from '../exerciseLibrary';
import { count } from '../metrics';
import { c, s } from '../theme/colors';
import { Button, Field, Sheet } from './UI';
import { Icon } from './Icon';

type Props = {
  onClose: () => void;
  onAdd: (items: Movement[]) => void;
  replaceGroup?: string;
  live?: boolean;
};

export function ExercisePicker({ onClose, onAdd, replaceGroup, live = false }: Props) {
  const [query, search] = useState('');
  const [filter, selectFilter] = useState(
    replaceGroup && groups.some((g) => g === replaceGroup) ? replaceGroup : 'Tous'
  );
  const [ratedOnly, setRatedOnly] = useState(false);
  const [typing, setTyping] = useState(false);
  const { height } = useWindowDimensions();
  const compact = height < 560 || (Platform.OS !== 'web' && typing);
  const [expanded, expand] = useState(false);
  const [selected, select] = useState<Movement[]>([]);
  const [review, showReview] = useState(false);
  const results = review ? selected : searchLibrary(query, filter, ratedOnly);
  const choose = (value: string) => {
    selectFilter(value);
    expand(false);
    showReview(false);
  };
  const reset = () => {
    choose('Tous');
    setRatedOnly(false);
    search('');
  };
  const toggle = (item: Movement) => {
    Keyboard.dismiss();
    if (replaceGroup) {
      select([item]);
      return;
    }
    const next = selected.includes(item) ? selected.filter((m) => m !== item) : [...selected, item];
    select(next);
    if (!next.length) showReview(false);
  };
  const chip = (name: string, active: boolean, onPress: () => void, arrow = false) => (
    <Pressable
      key={name}
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[
        s.row,
        {
          gap: 5,
          backgroundColor: active ? '#492A1D' : c.raised,
          paddingHorizontal: 13,
          minHeight: 40,
          borderRadius: 24,
        },
      ]}
    >
      {name === 'Niveau' && <Icon name="trend" size={16} color={active ? c.accent : c.muted} />}
      <Text style={{ fontWeight: '600', color: active ? c.accent : c.text, fontSize: 14 }}>{name}</Text>
      {arrow && <Icon name={expanded ? 'close' : 'down'} size={15} color={c.muted} />}
    </Pressable>
  );
  const muscle = filter !== 'Tous';
  return (
    <Sheet
      title={replaceGroup ? 'Remplacer' : 'Bibliothèque'}
      visible
      fixedContent
      close={onClose}
      footer={
        <View style={{ gap: 9 }}>
          {!compact && (
            <Text style={s.muted}>
              {replaceGroup
                ? 'Pour cette séance uniquement. Les champs en cours seront effacés.'
                : live
                  ? 'Ajout après l’exercice en cours, pour cette séance uniquement.'
                  : 'Chaque exercice commence avec 3 séries modifiables.'}
            </Text>
          )}
          <Button
            label={
              replaceGroup
                ? 'Remplacer l’exercice'
                : selected.length
                  ? 'Ajouter ' + count(selected.length, 'exercice')
                  : 'Choisis tes exercices'
            }
            icon="plus"
            disabled={!selected.length}
            onPress={() => onAdd(selected)}
          />
        </View>
      }
    >
      <View
        style={[s.row, { backgroundColor: c.raised, borderRadius: 15, paddingHorizontal: 12, gap: 8 }]}
      >
        <Icon name="search" color={c.muted} size={19} />
        <Field
          accessibilityLabel="Rechercher un exercice"
          placeholder="Exercice, muscle ou matériel"
          style={{ flex: 1, minWidth: 0, paddingHorizontal: 0 }}
          value={query}
          onChangeText={(v) => {
            search(v);
            showReview(false);
            expand(false);
          }}
          onFocus={() => {
            setTyping(true);
            expand(false);
          }}
          onBlur={() => setTyping(false)}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {!!query && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Effacer la recherche"
            hitSlop={9}
            onPress={() => search('')}
          >
            <Icon name="close" size={18} />
          </Pressable>
        )}
      </View>
      {!(typing && compact) && (
        <View style={[s.row, { gap: 7, flexWrap: 'wrap' }]}>
          {chip(muscle ? filter : 'Tous les muscles', muscle, () => expand(!expanded), true)}
          {chip('Niveau', ratedOnly, () => {
            setRatedOnly(!ratedOnly);
            expand(false);
            showReview(false);
          })}
        </View>
      )}
      {expanded && (
        <View style={[s.row, { gap: 6, flexWrap: 'wrap' }]}>
          {['Tous', ...groups].map((name) => chip(name, filter === name, () => choose(name)))}
        </View>
      )}
      <View style={s.spread}>
        <Text style={s.label}>{review ? 'Ordre d’ajout' : count(results.length, 'exercice')}</Text>
        {!!selected.length && (
          <Pressable
            accessibilityRole="button"
            hitSlop={6}
            onPress={() => {
              showReview(!review);
              expand(false);
            }}
          >
            <Text style={s.action}>
              {review ? 'Retour à la liste' : 'Sélection (' + selected.length + ')'}
            </Text>
          </Pressable>
        )}
      </View>
      <FlatList
        key={[query, filter, ratedOnly, review].join('|')}
        style={s.fill}
        data={results}
        extraData={selected}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        keyExtractor={(item) => item.name}
        ItemSeparatorComponent={() => <View style={s.divider} />}
        ListEmptyComponent={
          <View style={{ gap: 12, paddingTop: 15 }}>
            <Text style={s.body}>Aucun exercice trouvé.</Text>
            <Button variant="secondary" label="Réinitialiser la recherche" onPress={reset} />
            {!live && (
              <Text style={s.muted}>
                Tu peux aussi fermer la bibliothèque et créer un exercice sur mesure.
              </Text>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const order = selected.indexOf(item);
          const active = order >= 0;
          return (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={item.name}
              accessibilityState={{ checked: active }}
              onPress={() => toggle(item)}
              style={({ pressed }) => [
                s.row,
                { paddingVertical: 12, paddingRight: 6, opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <ExerciseArt name={item.name} group={item.muscleGroup} size={50} passive />
              <View style={[s.fill, { gap: 3 }]}>
                <Text style={[s.body, { fontWeight: '600', color: active ? c.accent : c.text }]}>
                  {item.name}
                </Text>
                <Text style={s.muted}>
                  {item.muscleGroup} · {item.equipment}
                  {item.hold ? ' · Durée' : ''}
                  {item.standard && <Text style={{ color: c.cool }}> · Niveau</Text>}
                </Text>
              </View>
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: active ? c.accent : c.raised,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {active ? (
                  <Text style={{ color: c.ink, fontWeight: '700' }}>{order + 1}</Text>
                ) : (
                  <Icon name="plus" size={18} />
                )}
              </View>
            </Pressable>
          );
        }}
      />
    </Sheet>
  );
}
