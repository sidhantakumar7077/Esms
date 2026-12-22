import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type IconProps = { size?: number; color?: string };

const base = (size: number, color: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none' as const,
  stroke: color,
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export const UserIcon = ({ size = 22, color = '#0A4FD6' }: IconProps) => (
  <Svg {...base(size, color)}>
    <Circle cx="12" cy="8" r="4" />
    <Path d="M4 20c0-3.6 3.6-6 8-6s8 2.4 8 6" />
  </Svg>
);

export const LockIcon = ({ size = 22, color = '#0A4FD6' }: IconProps) => (
  <Svg {...base(size, color)}>
    <Rect x="5" y="11" width="14" height="10" rx="2.5" />
    <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
    <Circle cx="12" cy="16" r="1" fill={color} />
  </Svg>
);

export const EyeIcon = ({ size = 22, color = '#3F4B6B' }: IconProps) => (
  <Svg {...base(size, color)}>
    <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <Circle cx="12" cy="12" r="3" />
  </Svg>
);

export const EyeOffIcon = ({ size = 22, color = '#3F4B6B' }: IconProps) => (
  <Svg {...base(size, color)}>
    <Path d="M2 12s3.6-7 10-7c2 0 3.8.7 5.3 1.7M22 12s-3.6 7-10 7c-2 0-3.8-.7-5.3-1.7" />
    <Path d="M3 3l18 18" />
  </Svg>
);

export const ArrowRightIcon = ({ size = 22, color = '#FFFFFF' }: IconProps) => (
  <Svg {...base(size, color)}>
    <Path d="M4 12h16M14 6l6 6-6 6" />
  </Svg>
);

export const ArrowLeftIcon = ({ size = 24, color = '#0B1F4D' }: IconProps) => (
  <Svg {...base(size, color)} strokeWidth={2.2}>
    <Path d="M20 12H4M10 6l-6 6 6 6" />
  </Svg>
);

export const ChevronDownIcon = ({ size = 20, color = '#0B1F4D' }: IconProps) => (
  <Svg {...base(size, color)} strokeWidth={2.4}>
    <Path d="M6 9l6 6 6-6" />
  </Svg>
);

export const ChevronRightIcon = ({ size = 20, color = '#0A5CE0' }: IconProps) => (
  <Svg {...base(size, color)} strokeWidth={2.6}>
    <Path d="M9 5l7 7-7 7" />
  </Svg>
);

export const CheckIcon =({ size = 16, color = '#FFFFFF' }: IconProps) => (
  <Svg {...base(size, color)} strokeWidth={3}>
    <Path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);

export const BookIcon = ({ size = 24, color = '#0A5CE0' }: IconProps) => (
  <Svg {...base(size, color)} strokeWidth={2}>
    <Path d="M12 7c-1.5-1.3-3.5-2-6-2H3v12h3c2.5 0 4.5.7 6 2 1.5-1.3 3.5-2 6-2h3V5h-3c-2.5 0-4.5.7-6 2zM12 7v12" />
  </Svg>
);

export const PaperclipIcon = ({ size = 16, color = '#5B6B88' }: IconProps) => (
  <Svg {...base(size, color)} strokeWidth={2}>
    <Path d="M20 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.5 17.2a1.7 1.7 0 0 1-2.4-2.4L15 7" />
  </Svg>
);

export const PlusIcon = ({ size = 22, color = '#FFFFFF' }: IconProps) => (
  <Svg {...base(size, color)} strokeWidth={2}>
    <Path d="M12 4v16M4 12h16" />
  </Svg>
);

export const ExternalLinkIcon = ({ size = 20, color = '#FFFFFF' }: IconProps) => (
  <Svg {...base(size, color)} strokeWidth={2}>
    <Path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5M15 3h6v6M10 14L21 3" />
  </Svg>
);

export const EditIcon = ({ size = 16, color = '#0A5CE0' }: IconProps) => (
  <Svg {...base(size, color)}>
    <Path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </Svg>
);

export const TrashIcon = ({ size = 16, color = '#E5484D' }: IconProps) => (
  <Svg {...base(size, color)}>
    <Path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6" />
  </Svg>
);

export const SendIcon = ({ size = 18, color = '#FFFFFF' }: IconProps) => (
  <Svg {...base(size, color)}>
    <Path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" />
  </Svg>
);
