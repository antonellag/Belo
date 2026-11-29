import Svg, { Path, Rect } from 'react-native-svg';

import { colors, sizes } from '@/theme/tokens';

type IconProps = { size?: number; color?: string };

export function GoogleIcon({ size = sizes.icon }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <Path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <Path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <Path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
    </Svg>
  );
}

export function AppleIcon({ size = sizes.icon, color = colors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill={color}
        d="M12.15 6.9c-.95 0-2.42-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.09 1.01 1.45 2.2 3.09 3.79 3.04 1.52-.07 2.09-.99 3.93-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.68-2.95 1.16-1.69 1.64-3.33 1.66-3.42-.04-.01-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.16-3.68 1.09-4.61 1.09zM15.53 3.83c.84-1.01 1.4-2.43 1.25-3.83-1.21.05-2.66.8-3.53 1.82-.78.9-1.45 2.34-1.27 3.71 1.34.1 2.72-.69 3.55-1.7"
      />
    </Svg>
  );
}

export function MailIcon({ size = sizes.icon, color = colors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Rect x="3" y="5" width="18" height="14" rx="2.5" />
      <Path d="M4 7l8 6 8-6" />
    </Svg>
  );
}

export function FaceIdIcon({ size = 64, color = colors.mint }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
      <Path d="M9 9v1.5M15 9v1.5M12 9v4h-1M9.5 16c1.5 1 3.5 1 5 0" />
    </Svg>
  );
}

export function CheckIcon({ size = 28, color = colors.mintInk }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M5 12.5l4.5 4.5L19 7.5" />
    </Svg>
  );
}

type StrokeIconProps = IconProps & { d: string };

/** Ícono de trazo genérico, con el mismo grosor en toda la app. */
function StrokeIcon({ size = sizes.iconLarge, color = colors.text, d }: StrokeIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} />
    </Svg>
  );
}

export const ArrowInIcon = (p: IconProps) => <StrokeIcon {...p} d="M17 7L7 17M7 9v8h8" />;
export const ArrowOutIcon = (p: IconProps) => <StrokeIcon {...p} d="M7 17L17 7M9 7h8v8" />;
export const SwapIcon = (p: IconProps) => <StrokeIcon {...p} d="M17 4l3 3-3 3M20 7H9a5 5 0 0 0-5 5M7 20l-3-3 3-3M4 17h11a5 5 0 0 0 5-5" />;
export const PlusIcon = (p: IconProps) => <StrokeIcon {...p} d="M12 5v14M5 12h14" />;
export const ChevronRightIcon = (p: IconProps) => <StrokeIcon {...p} d="M9 6l6 6-6 6" />;
export const ChevronDownIcon = (p: IconProps) => <StrokeIcon {...p} d="M6 9l6 6 6-6" />;
export const TrendIcon = (p: IconProps) => <StrokeIcon {...p} d="M3 17l6-6 4 4 8-8M15 7h6v6" />;
export const EyeIcon = (p: IconProps) => <StrokeIcon {...p} d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />;
export const EyeOffIcon = (p: IconProps) => (
  <StrokeIcon {...p} d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
);
export const HomeIcon = (p: IconProps) => <StrokeIcon {...p} d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />;
export const DollarIcon = (p: IconProps) => (
  <StrokeIcon {...p} d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.5 0-2.6-.6-3.1-1.6M12 6.5v11" />
);
export const CardIcon = (p: IconProps) => <StrokeIcon {...p} d="M3 6h18v12H3zM3 10h18" />;
export const MenuIcon = (p: IconProps) => <StrokeIcon {...p} d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM17 14v6M14 17h6" />;
export const QrIcon = (p: IconProps) => <StrokeIcon {...p} d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2" />;
/** Belo Air: un celular con señal a los costados. */
export const AirIcon = (p: IconProps) => <StrokeIcon {...p} d="M10 4h4a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 14 20h-4a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 10 4zM11 17h2M5.5 9a4.5 4.5 0 0 0 0 6M18.5 9a4.5 4.5 0 0 1 0 6M2.5 6.5a8 8 0 0 0 0 11M21.5 6.5a8 8 0 0 1 0 11" />;
export const LaptopIcon = (p: IconProps) => <StrokeIcon {...p} d="M4 5h16v11H4zM2 19h20" />;

/** Íconos del plan: base y metas. */
export const ShieldIcon = (p: IconProps) => <StrokeIcon {...p} d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />;
export const SproutIcon = (p: IconProps) => <StrokeIcon {...p} d="M12 21v-8M12 13c0-4 3-7 7-7 0 4-3 7-7 7zM12 15c0-3-2.5-5.5-6-5.5 0 3 2.5 5.5 6 5.5z" />;
export const DocIcon = (p: IconProps) => <StrokeIcon {...p} d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" />;
export const SunIcon = (p: IconProps) => (
  <StrokeIcon {...p} d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
);
export const SparkIcon = (p: IconProps) => <StrokeIcon {...p} d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />;
export const CarIcon = (p: IconProps) => <StrokeIcon {...p} d="M3 16v-3l2-5h14l2 5v3zM3 16h18M7 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />;
export const CameraIcon = (p: IconProps) => <StrokeIcon {...p} d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 10.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />;
export const ClipIcon = (p: IconProps) => <StrokeIcon {...p} d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.1-8.1a3.3 3.3 0 0 1 4.7 4.7l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.4-7.4" />;
export const MicIcon = (p: IconProps) => <StrokeIcon {...p} d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />;
export const SendIcon = (p: IconProps) => <StrokeIcon {...p} d="M12 19V5M6 11l6-6 6 6" />;
export const AtIcon = (p: IconProps) => <StrokeIcon {...p} d="M16 12a4 4 0 1 1-1.2-2.9M16 8v5.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1" />;
export const CloseIcon = (p: IconProps) => <StrokeIcon {...p} d="M6 6l12 12M18 6L6 18" />;
