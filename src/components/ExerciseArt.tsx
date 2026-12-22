import React, { memo, useState } from 'react';
import { Image, Linking, Pressable, Text, View } from 'react-native';
import Svg, { G, Polygon } from 'react-native-svg';
import front from '../../assets/exercises/bodyFront';
import back from '../../assets/exercises/bodyBack';
import { visuals, type Visual } from '../exerciseImages';
import { c, s } from '../theme/colors';
import { Icon } from './Icon';
import { Sheet, Link } from './UI';

const Anatomy = memo(function Anatomy({ parts }: { parts: string[] }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 230 230">
      {[front, back].map((side, i) => (
        <G key={i} transform={i ? 'translate(117 1)' : 'translate(0 1) scale(1.13)'}>
          {side.map((muscle) =>
            muscle.pointsArray.map((points, j) => (
              <Polygon
                key={muscle.slug + j}
                points={points}
                fill={parts.includes(muscle.slug) ? c.accent : '#72727B'}
              />
            ))
          )}
        </G>
      ))}
    </Svg>
  );
});

function Art({
  item,
  size = 54,
  wide = false,
  zoom = false,
}: {
  item: Visual;
  size?: number;
  wide?: boolean;
  zoom?: boolean;
}) {
  const frames = item.image?.frames;
  return (
    <View
      style={{
        width: wide ? '100%' : size,
        height: zoom ? undefined : wide ? 138 : size,
        backgroundColor: frames ? '#fff' : c.raised,
        borderRadius: wide ? 18 : 12,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: zoom ? 'column' : 'row',
        padding: wide ? 10 : 4,
        gap: wide ? 6 : 0,
      }}
    >
      {frames ? (
        (wide ? frames : [frames[0]]).map((src, i) => (
          <React.Fragment key={i}>
            {!!i && <Icon name={zoom ? 'down' : 'arrow'} color="#995333" size={18} />}
            <Image
              source={src}
              resizeMode="contain"
              resizeMethod="resize"
              style={zoom ? { height: 245, width: '100%' } : { flex: 1, height: '100%', minWidth: 0 }}
            />
          </React.Fragment>
        ))
      ) : (
        <>
          <View style={zoom ? { width: '100%', height: 245 } : { flex: 1, height: '100%' }}>
            <Anatomy parts={item.parts} />
          </View>
          {wide && !zoom && (
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={[s.label, { color: c.accent }]}>
                {item.parts.length ? 'Zone ciblée' : 'Anatomie'}
              </Text>
              <Text style={s.heading}>{item.muscle || item.title || 'Corps entier'}</Text>
            </View>
          )}
        </>
      )}
    </View>
  );
}
const licenseUrls: Record<string, string> = {
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
  MIT: 'https://opensource.org/license/mit',
};
type Props = { name: string; group?: string; size?: number; wide?: boolean; passive?: boolean };
export const ExerciseArt = memo(function ExerciseArt({ name, group, size, wide, passive }: Props) {
  const [show, open] = useState(false);
  const [selected, choose] = useState(0);
  const items = visuals(name, group);
  const item = items[selected] ?? items[0];
  const { image } = item;
  const caption = item.variant
    ? 'Variante illustrée · ' + item.variant
    : !image
      ? 'Carte musculaire'
      : item.combined
        ? item.title
        : image.frames.length > 1
          ? 'Deux positions'
          : 'Illustration';
  const credit = image?.author ?? 'HichamELBSI';
  const source = image?.source ?? 'https://www.npmjs.com/package/react-native-body-highlighter/v/2.0.0';
  const license = image?.license ?? 'MIT';
  if (passive) return <Art item={item} size={size} />;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={'Agrandir · ' + name + ' · ' + caption}
        onPress={() => open(true)}
        style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1, gap: 5 })}
      >
        <Art item={item} size={size} wide={wide} />
        {wide && (
          <View style={[s.row, { gap: 6 }]}>
            <Text style={[s.muted, { flex: 1 }]}>{caption}</Text>
            <Text style={s.action}>{items.length > 1 ? 'Voir les variantes' : 'Agrandir'}</Text>
          </View>
        )}
      </Pressable>
      {show && (
        <Sheet title={name || 'Exercice'} visible close={() => open(false)}>
          {items.length > 1 && (
            <View style={{ gap: 6 }}>
              {items.map((v, i) => (
                <Pressable
                  key={v.title}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selected === i }}
                  onPress={() => choose(i)}
                  style={[
                    s.row,
                    {
                      borderRadius: 14,
                      backgroundColor: i === selected ? '#462B20' : c.raised,
                      padding: 12,
                    },
                  ]}
                >
                  <Text style={[s.body, { flex: 1, color: selected === i ? c.accent : c.text }]}>
                    {v.title}
                  </Text>
                  {selected === i && <Icon name="check" color={c.accent} />}
                </Pressable>
              ))}
            </View>
          )}
          <Text style={s.muted}>
            {caption}
            {!image && item.muscle ? ' · ' + item.muscle : ''}
          </Text>
          <Art item={item} wide zoom />
          <View style={[s.spread, { flexWrap: 'wrap' }]}>
            <Link label={credit} color={c.muted} onPress={() => void Linking.openURL(source)} />
            <Link
              label={license}
              color={c.muted}
              onPress={() => void Linking.openURL(licenseUrls[license])}
            />
          </View>
        </Sheet>
      )}
    </>
  );
});
