import type { ComponentProps } from 'react';
import type Ionicons from '@expo/vector-icons/Ionicons';

export const C = {
  paper: '#F5F0E6',
  card: '#FFFCF6',
  ink: '#1E2622',
  muted: '#6B706A',
  faint: '#9A9D96',
  line: '#E4DBCB',
  moss: '#2D5B45',
  mossDeep: '#234A38',
  mossSoft: '#DCE8DF',
  tomato: '#E2553A',
  tomatoDeep: '#C9472F',
  tomatoSoft: '#FBE1D9',
  sun: '#F0B43C',
  sunSoft: '#FBEFD2',
  white: '#FFFFFF',
  overlay: 'rgba(30,38,34,0.45)',
};

export const F = {
  display: 'Fraunces_600SemiBold',
  displayItalic: 'Fraunces_600SemiBold_Italic',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const R = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };

export const shadow = {
  shadowColor: '#1E2622',
  shadowOpacity: 0.12,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 4,
};

export type IconName = ComponentProps<typeof Ionicons>['name'];

export const TAGLINE = 'Voice of the locals';
