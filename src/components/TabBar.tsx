import React from 'react';
import { View, Pressable, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { Icon, IconName } from './Icon';
import { c } from '../theme/colors';

export type TabKey = 'dashboard' | 'programs' | 'history' | 'profile';
const tabs: { key: TabKey; label: string; icon: IconName }[] = [
  { key: 'dashboard', label: 'Accueil', icon: 'home' },
  { key: 'programs', label: 'Programmes', icon: 'programs' },
  { key: 'history', label: 'Historique', icon: 'history' },
  { key: 'profile', label: 'Profil', icon: 'user' },
];

export default function TabBar({
  activeTab,
  onChange,
}: {
  activeTab: TabKey;
  onChange: (key: TabKey) => void;
}) {
  const compact = useWindowDimensions().width < 380;
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {tabs.map(({ key, icon, label }) => {
        const selected = key === activeTab;
        const color = selected ? c.accent : c.muted;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={label}
            onPress={() => onChange(key)}
            style={({ pressed }) => [
              styles.tab,
              selected && styles.selected,
              pressed && { opacity: 0.6 },
            ]}
          >
            <Icon
              name={icon}
              color={color}
              filled={selected && (icon === 'home' || icon === 'user')}
              size={23}
            />
            <Text
              style={{
                color,
                fontSize: compact ? 10 : 11,
                fontWeight: selected ? '700' : '500',
                textAlign: 'center',
              }}
            >
              {compact && key === 'programs' ? 'Cycles' : label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderRadius: 36,
    marginLeft: 10,
    marginRight: 76,
    marginBottom: 10,
    marginTop: 5,
    backgroundColor: '#1D1D20',
    borderWidth: 1,
    borderColor: '#323235',
    padding: 5,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
    paddingVertical: 6,
    gap: 3,
    borderRadius: 27,
  },
  selected: { backgroundColor: '#35302F' },
});
