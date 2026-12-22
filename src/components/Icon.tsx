import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { c } from '../theme/colors';

const paths = {
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0zM16 16l5 5',
  home: 'M3 10.2 10.6 3.7q1.4-1.2 2.8 0L21 10.2V19q0 2-2 2h-4v-6a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v6H5q-2 0-2-2Z',
  dumbbell: 'M3 7l4-4 3 3-4 4zM14 18l4-4 3 3-4 4zM8 8l8 8M2 5l3-3M19 22l3-3',
  programs: 'M3 7v10M6.5 5v14M17.5 5v14M21 7v10M1 12h2M6.5 12h11M21 12h2',
  history: 'M3 11a9 9 0 1 1 2.35 7.15M3 5v6h6M12 7v5l3.4 2',
  user: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM3.8 21c0-7.8 16.4-7.8 16.4 0z',
  right: 'm9 5 7 7-7 7',
  left: 'm15 5-7 7 7 7',
  down: 'm5 9 7 7 7-7',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M6 18 18 6',
  check: 'm4 12 5 5L20 6',
  play: 'M6 4.8Q6 2 8.5 3.5L20 10.6q2 1.4 0 2.8L8.5 20.5Q6 22 6 19.2Z',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  moon: 'M20.9 14.3A9.2 9.2 0 0 1 9.7 3.1a9.1 9.1 0 1 0 11.2 11.2Z',
  clock: 'M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM10 1h4m-2 7v5l3 2M19 6l1.5-1.5',
  calendar:
    'M3 7q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM3 10h18M8 3v4m8-4v4M8 14h1m3 0h1m3 0h.1M8 17h1m3 0h1',
  edit: 'm4 15 12-12q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5',
  chart: 'M4 20v-6M10 20V9M16 20V4M22 20v-9',
  trend: 'm2 17 7-7 4 4 8-9M15 5h6v6',
  trash: 'M3 6h18M9 6V3h6v3m-10 0 1 14h12l1-14m-9 4v6m4-6v6',
  heart: 'M12 21C9 18 2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-7 10-10 13Z',
  weight: 'M9 7a3 3 0 1 1 6 0M6 7h12l3 13H3z',
  pulse: 'M2 12h5l3-9 4 18 3-9h5',
  stack: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.15',
};
export type IconName = keyof typeof paths;
export function Icon({
  name,
  size = 22,
  color = c.text,
  filled = false,
}: {
  name: IconName;
  size?: number;
  color?: string;
  filled?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden={true}>
      <Path
        d={paths[name]}
        stroke={color}
        fill={filled || name === 'play' ? color : 'none'}
        strokeWidth={name === 'more' ? 3.7 : 1.9}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function Mark({ size = 29, color = c.accent }) {
  return (
    <Svg width={size * 1.17} height={size} viewBox="0 0 35 30" aria-hidden={true}>
      <Path d="M17 2H25L22 11H34L31 19H19L16 28H8L11 19H0L3 11H14Z M28 2H34L31.8 8H25.8Z" fill={color} />
    </Svg>
  );
}
