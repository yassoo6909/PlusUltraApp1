import { ExerciseArt } from './ExerciseArt';
import React from 'react';
import { View, Text } from 'react-native';
import { c, s } from '../theme/colors';
import { durationLabel, restLabel, Routine, target, TimedBlock } from '../trainingPlan';

function BlockLine({ block }: { block: TimedBlock }) {
  return (
    <View style={s.row}>
      <ExerciseArt name={block.name} size={46} />
      <View style={s.fill}>
        <Text style={[s.body, { fontWeight: '600', color: c.cool }]}>
          {block.name} · {durationLabel(block)}
        </Text>
        {!!block.detail && <Text style={s.muted}>{block.detail}</Text>}
      </View>
    </View>
  );
}

export function RoutineDetails({
  plan,
  warmup,
  guidance,
  offset = 0,
}: {
  plan: Routine;
  warmup?: TimedBlock;
  guidance?: string;
  offset?: number;
}) {
  return (
    <>
      {!!plan.focus && <Text style={s.body}>{plan.focus}</Text>}
      {!!guidance && <Text style={s.muted}>{guidance}</Text>}
      {warmup && <BlockLine block={warmup} />}
      {plan.exercises.map((ex, i) => (
        <View key={i} style={{ gap: 5 }}>
          <View style={s.divider} />
          <View style={[s.row, { alignItems: 'flex-start', paddingTop: 6 }]}>
            <ExerciseArt name={ex.name} group={ex.muscleGroup} size={58} />
            <View style={[s.fill, { gap: 3 }]}>
              <Text style={[s.body, { fontWeight: '600' }]}>
                <Text style={s.action}>{String(offset + i + 1).padStart(2, '0')} · </Text>
                {ex.name || 'Exercice ' + (offset + i + 1)}
              </Text>
              <Text style={s.muted}>
                {target(ex)}
                {ex.restSeconds ? ' · Repos ' + restLabel(ex) : ''}
              </Text>
              {!!ex.grip && <Text style={s.muted}>{ex.grip}</Text>}
            </View>
          </View>
        </View>
      ))}
      {plan.finish?.map((block) => (
        <BlockLine key={block.name} block={block} />
      ))}
    </>
  );
}
