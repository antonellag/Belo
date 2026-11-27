import { Image, type ImageStyle, type StyleProp } from 'react-native';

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
} as const;

export type IllustrationName = keyof typeof SOURCES;

/** Muestra una ilustración entera dentro de la caja (no se recorta). Es decorativa: no la lee el lector de pantalla. */
export function Illustration({ name, width, height, style }: { name: IllustrationName; width: number; height: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={SOURCES[name]} resizeMode="contain" style={[{ width, height }, style]} accessibilityIgnoresInvertColors aria-hidden />;
}
