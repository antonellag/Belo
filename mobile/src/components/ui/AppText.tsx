import { Text, type TextProps } from 'react-native';

import { colors, type TypeVariant, type as typeScale } from '@/theme/tokens';

type Tone = 'default' | 'muted' | 'dim' | 'mint' | 'danger' | 'inverse' | 'violet' | 'amber';

const toneColor: Record<Tone, string> = {
  default: colors.text,
  muted: colors.textMuted,
  dim: colors.textDim,
  mint: colors.mint,
  danger: colors.danger,
  inverse: colors.mintInk,
  // Violeta más claro que la marca para que el texto se lea sobre fondo oscuro.
  violet: '#B49BFF',
  amber: colors.amber,
};

export type AppTextProps = TextProps & {
  variant?: TypeVariant;
  tone?: Tone;
  align?: 'left' | 'center' | 'right';
};

/** Texto de la app. Toda tipografía pasa por acá para respetar la escala de tokens. */
export function AppText({ variant = 'body', tone = 'default', align, style, ...rest }: AppTextProps) {
  return <Text {...rest} style={[typeScale[variant], { color: toneColor[tone], textAlign: align }, style]} />;
}
