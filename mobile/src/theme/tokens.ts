import { Platform, type TextStyle } from 'react-native';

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
  mintSoft: 'rgba(43,245,180,0.12)',
  /** Meses flojos en el gráfico de ingresos. */
  amber: '#FFC15E',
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

/**
 * Misma tipografía que la web de Beli (presentación y portada):
 * títulos en Outfit fina (Light) y todo lo demás en Figtree, clara y amigable.
 */
export const fonts = {
  display: 'Outfit_300Light',
  regular: 'Figtree_400Regular',
  medium: 'Figtree_600SemiBold',
} as const;

export const type = {
  display: { fontFamily: fonts.display, fontSize: 34, lineHeight: 38, letterSpacing: -0.8 },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, letterSpacing: -0.5 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24 },
  button: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 20 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  code: { fontFamily: fonts.regular, fontSize: 26, lineHeight: 30 },
  amount: { fontFamily: fonts.display, fontSize: 46, lineHeight: 50, letterSpacing: -1 },
  amountDecimals: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30 },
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

/** Simulador de celular para ver la versión web en pantallas grandes. */
export const simulator = {
  /** Por debajo de este ancho de ventana la app ocupa toda la pantalla, sin simulador. */
  minWindowWidth: 600,
  margin: 24,
  toolbarHeight: 44,
  toolbarGap: 20,
  pageColor: '#0B0A10',
  pageGlow: 'rgba(123,77,255,0.18)',
  bezelColor: '#000000',
  frameColor: '#2A2A2E',
  frameHighlight: '#4A4A50',
  statusText: '#FFFFFF',
  homeIndicator: 'rgba(255,255,255,0.85)',
  systemFont: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif',
  storageKey: 'beli.simulador.dispositivo',
} as const;

/** Dispositivos del simulador, en puntos (iPhone) o dp (Android), con sus áreas seguras. */
export const devices = {
  iphone: {
    label: 'iPhone 17 Pro',
    width: 402,
    height: 874,
    radius: 55,
    bezel: 11,
    insets: { top: 62, bottom: 34, left: 0, right: 0 },
    statusBarHeight: 54,
    camera: { kind: 'island', width: 124, height: 36, top: 11 },
  },
  android: {
    label: 'Pixel 10',
    width: 412,
    height: 915,
    radius: 40,
    bezel: 9,
    insets: { top: 40, bottom: 24, left: 0, right: 0 },
    statusBarHeight: 40,
    camera: { kind: 'hole', width: 14, height: 14, top: 13 },
  },
} as const;
export type DeviceId = keyof typeof devices;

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

/**
 * Sin el borde de foco del navegador en los campos de texto grandes (en la web Chrome dibuja uno naranja).
 * El campo ya muestra el cursor; el foco sigue siendo accesible con el teclado.
 */
export const noFocusRing: TextStyle = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : {};

