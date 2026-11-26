/**
 * Tokens de diseño de Beli. Única fuente de colores, espacios, radios, tipografía y movimiento.
 * Regla: ningún componente usa un valor visual que no salga de acá.
 * Valores provisorios hasta tener la identidad final de Figma.
 */

export const colors = {
  bg: '#050507',
  surface: '#141416',
  surfaceRaised: '#1C1C20',
  surfacePressed: '#26262B',
  border: 'rgba(255,255,255,0.08)',
  borderStrong: 'rgba(255,255,255,0.16)',
  text: '#F5F3FA',
  textMuted: '#A8A4B8',
  textDim: '#6B6880',
  violet: '#7B4DFF',
  violetDeep: '#5A34F0',
  violetGlow: 'rgba(123,77,255,0.55)',
  mint: '#2BF5B4',
  mintInk: '#03140E',
  danger: '#FF5A5A',
  dangerSoft: 'rgba(255,90,90,0.12)',
  white: '#FFFFFF',
  transparent: 'transparent',
} as const;

/** Paletas de Beli: base + 4 manchas de color para el cuerpo esmerilado. */
export const beliPalettes = {
  violeta: { base: '#5A34F0', c1: '#55D3FF', c2: '#C7A0FF', c3: '#3FC3C6', c4: '#4320D6', smile: '#2BF5B4' },
  menta: { base: '#16B489', c1: '#7FF0FF', c2: '#A6FFDE', c3: '#3D8BFF', c4: '#0C8A6A', smile: '#FFFFFF' },
  coral: { base: '#E24C60', c1: '#FFB36B', c2: '#FF9AD5', c3: '#A65BFF', c4: '#C22E48', smile: '#2BF5B4' },
  cielo: { base: '#2E78EE', c1: '#6FF0FF', c2: '#B0C6FF', c3: '#7B4DFF', c4: '#1D56CC', smile: '#2BF5B4' },
  ambar: { base: '#EE9A36', c1: '#FFE08A', c2: '#FF93B5', c3: '#FF6A3D', c4: '#D27614', smile: '#2BF5B4' },
} as const;
export type BeliColor = keyof typeof beliPalettes;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 12,
  md: 18,
  lg: 28,
  pill: 999,
} as const;

/** Outfit fina: títulos en Medium y todo lo demás en Regular, para una sensación refinada. */
export const fonts = {
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
} as const;

export const type = {
  display: { fontFamily: fonts.medium, fontSize: 32, lineHeight: 38, letterSpacing: -0.4 },
  title: { fontFamily: fonts.medium, fontSize: 26, lineHeight: 32, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  button: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 20 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  code: { fontFamily: fonts.regular, fontSize: 26, lineHeight: 30 },
  amount: { fontFamily: fonts.medium, fontSize: 44, lineHeight: 50, letterSpacing: -0.5 },
  amountDecimals: { fontFamily: fonts.regular, fontSize: 24, lineHeight: 30 },
} as const;
export type TypeVariant = keyof typeof type;

export const sizes = {
  button: 56,
  field: 56,
  codeBox: 52,
  iconButton: 44,
  icon: 20,
  iconLarge: 24,
  dot: 8,
  avatar: 48,
  beliButton: 58,
  action: 72,
  movementIcon: 40,
  highlight: 112,
  nav: 84,
  qr: 68,
  amount: 44,
  amountDecimals: 24,
} as const;

/** Degradados de la home (diseño de Figma). */
export const gradients = {
  diagnosis: ['#6A2BFF', '#2B1B66', '#0C3A2B', '#2A1E70', '#7B4DFF'],
  metal: ['#FAFAFA', '#A8A8A8', '#EDEDED', '#7A7A7A', '#D9D9D9'],
  avatar: ['#FFB3A6', '#C77BFF', '#6A1CFF'],
  beliButton: ['#134634', '#0A1F18'],
} as const;

/** Marco de celular para ver la versión web en pantallas grandes. */
export const webFrame = {
  minWindowWidth: 600,
  width: 390,
  height: 844,
  margin: 24,
  radius: 52,
  bezel: 10,
  bezelColor: '#000000',
  pageColor: '#0B0A10',
} as const;

/** Movimiento con mesura: una animación protagonista por pantalla. */
export const motion = {
  fast: 150,
  base: 260,
  slow: 450,
  pressScale: 0.97,
  float: 3200,
  /** Pantalla de carga violeta al abrir la app. */
  splashHold: 1900,
  splashFade: 350,
  /** Carrusel de bienvenida: cada cuánto avanza solo y cuánto dura el pase. */
  carouselInterval: 4500,
  carouselSlide: 450,
} as const;
