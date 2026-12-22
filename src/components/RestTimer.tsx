import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { c, s } from '../theme/colors';
import { Button, Round } from './UI';

export default function RestTimer({
  started,
  duration,
  onFinish,
  adjust,
}: {
  started: number;
  duration: number;
  adjust: (delta: number) => void;
  onFinish: () => void;
}) {
  const seconds = duration;
  const [now, tick] = useState(Date.now);
  const left = Math.max(0, seconds - Math.floor((now - started) / 1000));
  useEffect(() => {
    const interval = setInterval(() => tick(Date.now()), 250);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => {
    if (!left) onFinish();
  }, [left, onFinish]);
  const time = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
  return (
    <View style={[s.card, { backgroundColor: '#262337' }]}>
      <View style={s.spread}>
        <View>
          <Text style={[s.label, { color: c.cool }]}>Repos</Text>
          <Text accessibilityRole="timer" style={[s.number, { fontSize: 42 }]}>
            {time}
          </Text>
        </View>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <View style={s.row}>
            <Round
              icon="minus"
              label="Retirer 30 secondes"
              onPress={() => adjust(-30)}
              background="#403A59"
            />
            <Round
              icon="plus"
              label="Ajouter 30 secondes"
              onPress={() => adjust(30)}
              background="#403A59"
            />
          </View>
          <Text style={s.muted}>± 30 s</Text>
        </View>
      </View>
      <View style={{ height: 5, borderRadius: 4, backgroundColor: '#4D4767' }}>
        <View
          style={{
            width: (100 * Math.min(1, left / Math.max(1, seconds)) + '%') as `${number}%`,
            height: 5,
            borderRadius: 4,
            backgroundColor: c.cool,
          }}
        />
      </View>
      <Button
        label="Passer le repos"
        onPress={onFinish}
        style={{ backgroundColor: c.cool, minHeight: 44, marginRight: 55 }}
      />
    </View>
  );
}
