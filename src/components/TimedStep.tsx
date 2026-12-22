import { ExerciseArt } from './ExerciseArt';
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import type { BlockResult } from '../context/AppContext';
import { durationLabel, TimedBlock } from '../trainingPlan';
import { c, s } from '../theme/colors';
import { Button, Link, Round } from './UI';
import { Icon } from './Icon';

type Props = {
  block: TimedBlock;
  remaining?: string;
  guidance?: string;
  onExit: () => void;
  onNext: (result?: BlockResult) => void;
};

export function TimedStep({ block, remaining, guidance, onExit, onNext }: Props) {
  const [minutes, setMinutes] = useState(block.minutes ?? 0);
  const [start, run] = useState<number>();
  const [paused, saveElapsed] = useState(0);
  const [now, tick] = useState(Date.now);
  const elapsed = paused + (start === undefined ? 0 : Math.max(0, now - start));
  const seconds = Math.floor(elapsed / 1000);
  const limit = minutes * 60;
  const complete = limit > 0 && seconds >= limit;
  const shown = limit ? Math.max(0, limit - seconds) : seconds;
  useEffect(() => {
    if (start === undefined || complete) return;
    const interval = setInterval(() => tick(Date.now()), 250);
    return () => clearInterval(interval);
  }, [start, complete]);

  function toggle() {
    const time = Date.now();
    tick(time);
    if (start === undefined) run(time);
    else {
      saveElapsed(paused + time - start);
      run(undefined);
    }
  }

  return (
    <>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.spread}>
          <Text style={[s.label, { color: c.cool }]}>{guidance ? 'Préparation' : 'Fin de séance'}</Text>
          <Link label="Terminer" onPress={onExit} />
        </View>
        <View style={{ gap: 10 }}>
          <ExerciseArt name={block.name} group={block.name.startsWith('Core') ? 'Abdos' : ''} wide />
          <Text accessibilityRole="header" style={s.title}>
            {block.name}
          </Text>
          <Text style={s.body}>{[durationLabel(block), block.detail].filter(Boolean).join(' · ')}</Text>
        </View>
        <View style={[s.card, { alignItems: 'center', gap: 18, paddingVertical: 24 }]}>
          <Icon name={complete ? 'check' : 'clock'} color={complete ? c.green : c.cool} size={28} />
          <View style={[s.row, { gap: 8 }]}>
            {block.maxMinutes && !elapsed && !start && (
              <Round
                icon="minus"
                label="Retirer une minute"
                background={c.raised}
                onPress={() => setMinutes((m) => Math.max(block.minutes ?? 0, m - 1))}
              />
            )}
            <Text accessibilityRole="timer" style={[s.number, { fontSize: 52, flexShrink: 1 }]}>
              {Math.floor(shown / 60)}:{String(shown % 60).padStart(2, '0')}
            </Text>
            {block.maxMinutes && !elapsed && !start && (
              <Round
                icon="plus"
                label="Ajouter une minute"
                background={c.raised}
                onPress={() => setMinutes((m) => Math.min(block.maxMinutes ?? m, m + 1))}
              />
            )}
          </View>
          {limit > 0 && (
            <View style={{ height: 6, borderRadius: 3, width: '100%', backgroundColor: c.line }}>
              <View
                style={{
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: c.cool,
                  width: `${Math.min(100, (seconds * 100) / limit)}%`,
                }}
              />
            </View>
          )}
          {complete ? (
            <Text style={[s.body, { color: c.green }]} accessibilityLiveRegion="polite">
              Temps écoulé
            </Text>
          ) : (
            <Button
              label={start ? 'Pause' : paused ? 'Reprendre' : 'Démarrer le chrono'}
              variant="secondary"
              onPress={toggle}
            />
          )}
        </View>
        {!!guidance && <Text style={s.muted}>{guidance}</Text>}
        {!!remaining && <Text style={s.muted}>Ensuite · {remaining}</Text>}
      </ScrollView>
      <View style={[s.footer, s.detailFooter]}>
        <Button
          icon="check"
          label={remaining ? 'Étape effectuée' : 'Valider et terminer'}
          onPress={() => onNext({ name: block.name, seconds: complete ? limit : seconds || undefined })}
        />
        <Button
          variant="quiet"
          label={remaining ? 'Passer cette étape' : 'Passer et terminer'}
          onPress={() => onNext()}
        />
      </View>
    </>
  );
}
