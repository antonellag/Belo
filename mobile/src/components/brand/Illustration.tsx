import { Image, type DimensionValue, type ImageStyle, type StyleProp } from 'react-native';

/**
 * Ilustraciones oficiales de belo: isométricas, violeta con canto negro, contorno menta y,
 * a veces, un holograma menta que sale del celular. Van en lo más visual: novedades,
 * recomendaciones y categorías. Ver Vault-Belo/Diseño/Dirección visual.
 */
const SOURCES = {
  'tienda-cripto': require('@/assets/ilustraciones/tienda-cripto.png'),
  'tarjeta-global': require('@/assets/ilustraciones/tarjeta-global.png'),
  'posnet-tarjeta': require('@/assets/ilustraciones/posnet-tarjeta.png'),
  'qr-pago': require('@/assets/ilustraciones/qr-pago.png'),
  'celular-dolar': require('@/assets/ilustraciones/celular-dolar.png'),
  'tarjeta-belo': require('@/assets/ilustraciones/tarjeta-belo.png'),
  belotag: require('@/assets/ilustraciones/belotag.png'),
  'cupula-cripto': require('@/assets/ilustraciones/cupula-cripto.png'),
  'monedas-cripto': require('@/assets/ilustraciones/monedas-cripto.png'),
  'alcancia-holograma': require('@/assets/ilustraciones/alcancia-holograma.png'),
  'banco-plataformas': require('@/assets/ilustraciones/banco-plataformas.png'),
  // Estas dos traen el fondo pintado: van como banner entero.
  valijas: require('@/assets/ilustraciones/valijas.png'),
  libros: require('@/assets/ilustraciones/libros.png'),
} as const;

export type IllustrationName = keyof typeof SOURCES;

/**
 * Muestra una ilustración. Por defecto entera dentro de la caja; con fit="cover" llena la caja
 * (para las que traen el fondo pintado). Es decorativa: no la lee el lector de pantalla.
 */
export function Illustration({ name, width, height, fit = 'contain', style }: { name: IllustrationName; width: DimensionValue; height: DimensionValue; fit?: 'contain' | 'cover'; style?: StyleProp<ImageStyle> }) {
  return <Image source={SOURCES[name]} resizeMode={fit} style={[{ width, height }, style]} accessibilityIgnoresInvertColors aria-hidden />;
}
