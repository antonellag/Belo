import { Image } from 'expo-image';

const RATIO = 331 / 183;

/** Logo oficial de belo (blanco con la sonrisa turquesa, fondo transparente). */
export function BeloLogo({ width = 140 }: { width?: number }) {
  return (
    <Image
      source={require('@/assets/images/belo-logo.png')}
      style={{ width, height: width / RATIO }}
      contentFit="contain"
      accessibilityLabel="belo"
      accessibilityRole="image"
    />
  );
}
