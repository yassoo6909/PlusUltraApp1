import React, { memo, useId } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
  Text,
} from 'react-native-svg';

// A bumper plate in profile. All contours share one axis so the artwork scales
// with the card, including the lettering and the machined centre sleeve.
export const Plate = memo(function Plate({ accent = '#FF773D' }: { accent?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const paint = (key: string) => 'url(#' + id + key + ')';
  const gradients = {
    wall: [
      '#09090B',
      '#77777A',
      '#3F3F44',
      '#27272A',
      '#19191C',
      '#101012',
      '#070708',
      '#060607',
      '#242426',
      '#080808',
    ],
    rim: ['#F3EFEB', '#747579', '#39393C', '#111113', '#09090A', '#49494B'],
    front: ['#5C5C60', '#38383C', '#262629', '#17171A', '#101012', '#222226'],
    face: ['#333336', '#17171A', '#0F0F11', '#161618', '#252529'],
    inset: ['#060607', '#17171B', '#38383B', '#969699'],
    metal: [
      '#38393B',
      '#D6D7DD',
      '#737379',
      '#FDFDFA',
      '#ACACAC',
      '#58575B',
      '#DDDDE1',
      '#FBFAFA',
      '#636369',
    ],
    inside: ['#111114', '#39393C', '#96959B', '#3C3D40', '#0E0E10', '#050506', '#494A4C'],
  };
  return (
    <Svg width="100%" height="100%" viewBox="0 -14 270 285" aria-hidden={true}>
      <Defs>
        {Object.entries(gradients).map(([name, colors]) => (
          <LinearGradient
            key={name}
            id={id + name}
            x1={name === 'wall' ? '50%' : '12%'}
            y1="0%"
            x2={name === 'wall' ? '50%' : '88%'}
            y2="100%"
          >
            {colors.map((color, i) => (
              <Stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
            ))}
          </LinearGradient>
        ))}
        <RadialGradient id={id + 'shadow'}>
          <Stop offset="0" stopColor="#300C03" stopOpacity=".78" />
          <Stop offset="1" stopColor="#300C03" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx="148" cy="248" rx="150" ry="28" fill={paint('shadow')} />
      <G transform="translate(165 142) rotate(24)">
        {[-51, -25, 1].map((x, i) => (
          <G key={i} transform={'translate(' + x + ' 0)'}>
            <Path d="M-25 -117H0V117H-25A85 117 0 0 1-25-117Z" fill={paint('wall')} />
            <Path d="M-23 -116A85 116 0 0 0-23 116" fill="none" stroke="#fff" opacity=".14" />
            <Path d="M-21 -116A85 116 0 0 0-21 116" fill="none" stroke="#000" opacity=".32" />
            <Ellipse rx="86" ry="117" fill={paint('rim')} />
            <Ellipse rx="84" ry="115" fill={i === 2 ? paint('front') : '#080809'} />
          </G>
        ))}
        <G transform="translate(3 0) scale(.73 1)">
          <Circle r="110" stroke={paint('rim')} fill="none" strokeWidth="1.5" />
          <Circle r="106" fill={paint('inset')} />
          <Circle r="103" fill={paint('face')} />
          {[99, 96, 62, 59, 56].map((r) => (
            <Circle key={r} r={r} stroke={paint('inset')} opacity=".34" fill="none" />
          ))}
          {'PLUSULTRA'.split('').map((letter, i) => (
            <Text
              key={i}
              transform={'rotate(' + (-66 + i * 12 + (i > 3 ? 6 : 0)) + ')'}
              x="0"
              y="-70"
              fill="#E6E5E3"
              textAnchor="middle"
              fontSize="21"
              fontWeight="900"
            >
              {letter}
            </Text>
          ))}
          {[-79, 79].map((x) => (
            <G key={x}>
              <Text x={x} y="4" textAnchor="middle" fill="#DDDBD8" fontSize="19" fontWeight="900">
                20
              </Text>
              <Text x={x} y="16" textAnchor="middle" fill="#DDDBD8" fontSize="10" fontWeight="700">
                KG
              </Text>
            </G>
          ))}
          <Path
            d="M-2 68H6L3 77H15L12 85H0L-3 94H-11L-8 85H-19L-16 77H-5Z M9 68H15L13 74H7Z"
            fill={accent}
          />
          <Circle r="53" fill={paint('rim')} />
          <Circle r="51" fill={paint('front')} />
          <Circle r="36" fill={paint('inset')} />
          <Circle r="32" fill={paint('metal')} stroke="#89888B" strokeWidth=".7" />
          {[25, 27, 29, 30].map((r) => (
            <Circle key={r} r={r} fill="none" stroke="#131317" opacity=".2" strokeWidth=".5" />
          ))}
          <Circle r="23" fill={paint('inside')} stroke="#D8D8D8" />
          <Ellipse cx="-5" cy="0" rx="17.5" ry="21" fill="#060607" />
        </G>
      </G>
    </Svg>
  );
});

export const Moon = memo(function Moon() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width="100%" height="100%" viewBox="0 0 270 285" aria-hidden={true}>
      <Defs>
        <LinearGradient id={id + 'night'} x1="0%" y1="0%" x2="95%" y2="100%">
          <Stop offset="0" stopColor="#4A4579" />
          <Stop offset=".54" stopColor="#19182D" />
          <Stop offset=".9" stopColor="#090917" />
          <Stop offset="1" stopColor="#353056" />
        </LinearGradient>
      </Defs>
      <G transform="translate(145 160) rotate(-25)">
        <Circle r="110" fill={'url(#' + id + 'night)'} />
        {[94, 98, 102, 106].map((r) => (
          <Circle key={r} r={r} stroke="#E8E3FF" opacity=".16" fill="none" />
        ))}
        <Path d="M-15 -62 A62 62 0 1 0 58 22 A70 70 0 0 1 -15 -62" fill="#C5C0FF" />
        {[
          [21, -21, 1],
          [49, -48, 0.52],
          [54, 2, 0.34],
        ].map(([x, y, k]) => (
          <Path
            key={x}
            transform={'translate(' + x + ' ' + y + ') scale(' + k + ')'}
            fill="#EDEBFF"
            d="M0 -21 Q2 -2 17 0 Q2 2 0 21 Q-2 2 -17 0 Q-2 -2 0 -21Z"
          />
        ))}
      </G>
    </Svg>
  );
});
