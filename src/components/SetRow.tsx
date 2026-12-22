import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { WeightUnit } from '../context/AppContext';
import { displayWeight, storeWeight } from '../metrics';
import { c, s } from '../theme/colors';
import { Icon } from './Icon';
import { Field, Round } from './UI';

type Series = { weight: string; reps: string; rpe: string };
const fields = ['weight', 'reps', 'rpe'] as const;
export type FieldKey = keyof Series;

export function SetHeader({ unit, hold }: { unit: WeightUnit; hold?: boolean }) {
  return (
    <View style={[s.row, { gap: 6 }]}>
      <Text style={{ width: 24 }} />
      {[hold ? '' : unit, hold ? 'Sec.' : 'Rép.', 'RPE'].map((label) => (
        <Text key={label} style={[s.muted, { flex: 1, textAlign: 'center' }]}>
          {label}
        </Text>
      ))}
      <View style={{ width: 44 }} />
    </View>
  );
}

function WeightField({
  value,
  unit,
  update,
  label,
  disabled,
}: {
  value: string;
  unit: WeightUnit;
  update: (v: string) => void;
  label: string;
  disabled: boolean;
}) {
  const [draft, setDraft] = useState<string>();
  useEffect(() => {
    if (disabled) setDraft(undefined);
  }, [disabled]);
  return (
    <Field
      style={{
        flex: 1,
        minWidth: 0,
        paddingHorizontal: 1,
        textAlign: 'center',
        fontWeight: '600',
        backgroundColor: disabled ? 'transparent' : c.raised,
      }}
      placeholder="—"
      keyboardType="decimal-pad"
      editable={!disabled}
      accessibilityLabel={label}
      value={draft ?? displayWeight(value, unit)}
      onBlur={() => setDraft(undefined)}
      onChangeText={(v) => {
        if (/^\d{0,5}([.,]\d{0,2})?$/.test(v)) {
          setDraft(v);
          update(storeWeight(/^\d/.test(v) ? v : v ? '0' + v : v, unit));
        }
      }}
    />
  );
}

export default function SetRow({
  index,
  set,
  unit,
  update,
  remove,
  validate,
  done = false,
  active = false,
  goal,
  hold,
}: {
  index: number;
  set: Series;
  unit: WeightUnit;
  update: (field: FieldKey, v: string) => void;
  remove?: () => void;
  validate?: () => void;
  done?: boolean;
  active?: boolean;
  goal?: string;
  hold?: boolean;
}) {
  const prefix = 'Série ' + (index + 1) + ' · ';
  return (
    <View style={[s.row, { gap: 6 }]}>
      <Text
        style={{
          color: done ? c.green : active ? c.accent : c.muted,
          fontWeight: '700',
          width: 24,
          textAlign: 'center',
        }}
      >
        {index + 1}
      </Text>
      {fields.map((key) =>
        key === 'weight' && hold ? (
          <View key={key} style={{ flex: 1 }} />
        ) : key === 'weight' ? (
          <WeightField
            key={key}
            value={set.weight}
            unit={unit}
            label={prefix + 'Charge en ' + unit}
            disabled={done}
            update={(v) => update(key, v)}
          />
        ) : (
          <Field
            key={key}
            style={{
              flex: 1,
              minWidth: 0,
              paddingHorizontal: 1,
              textAlign: 'center',
              fontWeight: '600',
              backgroundColor: done ? 'transparent' : c.raised,
            }}
            placeholder={key === 'reps' && goal && !hold ? goal.split(' ')[0] : '—'}
            keyboardType={key === 'reps' ? 'number-pad' : 'decimal-pad'}
            editable={!done}
            accessibilityLabel={
              prefix + (key === 'reps' ? (hold ? 'Durée en secondes' : 'Répétitions') : 'RPE')
            }
            value={set[key].replace('.', ',')}
            onChangeText={(v) => {
              if ((key === 'reps' ? /^\d{0,4}$/ : /^\d{0,2}([.,]\d?)?$/).test(v)) update(key, v);
            }}
          />
        )
      )}
      {remove ? (
        <Round
          label={'Retirer la série ' + (index + 1)}
          icon="minus"
          background="transparent"
          onPress={remove}
        />
      ) : done ? (
        <View
          style={{ width: 44, alignItems: 'center' }}
          accessible
          accessibilityLabel={prefix + 'validée'}
        >
          <Icon name="check" color={c.green} />
        </View>
      ) : validate ? (
        <Round
          label={'Marquer la série ' + (index + 1) + ' comme faite'}
          icon="check"
          color={active ? c.ink : c.text}
          background={active ? c.accent : c.line}
          onPress={validate}
        />
      ) : (
        <View style={{ width: 44 }} />
      )}
    </View>
  );
}
