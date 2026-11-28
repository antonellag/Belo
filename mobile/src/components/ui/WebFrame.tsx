import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaFrameContext, SafeAreaInsetsContext, SafeAreaProvider } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import { useSession } from '@/state/session';
import { colors, devices, fonts, radius, simulator, spacing, type DeviceId } from '@/theme/tokens';
import { storage } from '@/lib/storage';
import { BELI_STATE_KEY } from '@/state/beli';

/**
 * Simulador de celular para la versión web.
 * En pantallas grandes muestra la app dentro de un iPhone o un Android, con barra de estado,
 * cámara, indicador de inicio y áreas seguras reales, y se achica si la ventana es baja.
 * En el teléfono (y en la web angosta) la app ocupa toda la pantalla y respeta las áreas seguras reales.
 */
export function WebFrame({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'web') return <>{children}</>;
  // Web a pantalla completa (el celular, o la app instalada en el inicio): Expo Router en la web
  // deja las áreas seguras en cero, así que la app quedaba debajo de la hora y la batería del iPhone.
  // Este proveedor lee las áreas reales del navegador (env(safe-area-inset-*)).
  if (width < simulator.minWindowWidth) return <SafeAreaProvider>{children}</SafeAreaProvider>;
  return (
    <Simulator windowHeight={height} windowWidth={width}>
      {children}
    </Simulator>
  );
}

function readDevice(): DeviceId {
  try {
    const saved = globalThis.localStorage?.getItem(simulator.storageKey);
    if (saved === 'iphone' || saved === 'android') return saved;
  } catch {
    // Sin acceso al almacenamiento: se usa el iPhone.
  }
  return 'iphone';
}

function Simulator({ children, windowWidth, windowHeight }: { children: ReactNode; windowWidth: number; windowHeight: number }) {
  const [deviceId, setDeviceId] = useState<DeviceId>(readDevice);
  const device = devices[deviceId];
  const { signOut } = useSession();

  const chooseDevice = (id: DeviceId) => {
    setDeviceId(id);
    try {
      globalThis.localStorage?.setItem(simulator.storageKey, id);
    } catch {
      // Si no se puede guardar, la elección vale solo para esta visita.
    }
  };

  const restart = async () => {
    await signOut();
    // También vuelve la cuenta de Beli al principio (novedad, diagnóstico, plan).
    await storage.remove(BELI_STATE_KEY);
    globalThis.location?.reload();
  };

  const outerW = device.width + device.bezel * 2;
  const outerH = device.height + device.bezel * 2;
  const availableH = windowHeight - simulator.margin * 2 - simulator.toolbarHeight - simulator.toolbarGap;
  const availableW = windowWidth - simulator.margin * 2;
  const scale = Math.min(1, availableH / outerH, availableW / outerW);

  const insets = useMemo(() => ({ ...device.insets }), [device]);
  const frame = useMemo(() => ({ x: 0, y: 0, width: device.width, height: device.height }), [device]);

  return (
    <View style={styles.page}>
      <View style={styles.glow} pointerEvents="none" />

      <View style={styles.toolbar}>
        <View style={styles.segmented} accessibilityRole="radiogroup" accessibilityLabel="Dispositivo">
          {(Object.keys(devices) as DeviceId[]).map((id) => {
            const selected = id === deviceId;
            return (
              <Pressable
                key={id}
                onPress={() => chooseDevice(id)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={[styles.segment, selected && styles.segmentOn]}>
                <Text style={[styles.toolbarText, selected && styles.toolbarTextOn]}>{devices[id].label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable onPress={restart} accessibilityRole="button" style={({ pressed }) => [styles.restart, pressed && styles.restartPressed]}>
          <Text style={styles.toolbarText}>Reiniciar demo</Text>
        </Pressable>
      </View>

      {/* La caja ocupa el tamaño ya achicado; adentro, el celular a tamaño real con escala. */}
      <View style={{ width: outerW * scale, height: outerH * scale }}>
        <View
          style={[
            styles.phone,
            {
              width: outerW,
              height: outerH,
              padding: device.bezel,
              borderRadius: device.radius + device.bezel,
              transform: [{ translateX: (outerW * (scale - 1)) / 2 }, { translateY: (outerH * (scale - 1)) / 2 }, { scale }],
            },
          ]}>
          <SideButtons deviceId={deviceId} />
          <View style={[styles.screen, { borderRadius: device.radius }]}>
            <SafeAreaFrameContext.Provider value={frame}>
              <SafeAreaInsetsContext.Provider value={insets}>{children}</SafeAreaInsetsContext.Provider>
            </SafeAreaFrameContext.Provider>
            <StatusBar deviceId={deviceId} />
            <HomeIndicator />
          </View>
        </View>
      </View>
    </View>
  );
}

function useClock() {
  const format = () => {
    const d = new Date();
    return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const [time, setTime] = useState(format);
  useEffect(() => {
    const id = setInterval(() => setTime(format()), 15_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

/** Barra de estado del sistema: hora, cámara, señal, wifi y batería. No recibe toques. */
function StatusBar({ deviceId }: { deviceId: DeviceId }) {
  const time = useClock();
  const device = devices[deviceId];
  const { camera } = device;
  const ios = deviceId === 'iphone';

  return (
    <View style={[styles.statusBar, { height: device.statusBarHeight }]} pointerEvents="none">
      <View
        style={[
          styles.camera,
          { width: camera.width, height: camera.height, top: camera.top, marginLeft: -camera.width / 2, borderRadius: camera.height / 2 },
        ]}
      />
      <View style={[styles.statusSide, ios ? styles.statusLeftIos : styles.statusLeftAndroid]}>
        <Text style={[styles.statusTime, !ios && styles.statusTimeAndroid]}>{time}</Text>
      </View>
      <View style={[styles.statusSide, styles.statusRight, ios ? styles.statusRightIos : styles.statusRightAndroid]}>
        <Signal />
        <Wifi />
        <Battery />
      </View>
    </View>
  );
}

function Signal() {
  return (
    <Svg width={18} height={12} viewBox="0 0 18 12">
      <Rect x={0} y={8} width={3} height={4} rx={1} fill={simulator.statusText} />
      <Rect x={5} y={5.5} width={3} height={6.5} rx={1} fill={simulator.statusText} />
      <Rect x={10} y={3} width={3} height={9} rx={1} fill={simulator.statusText} />
      <Rect x={15} y={0} width={3} height={12} rx={1} fill={simulator.statusText} />
    </Svg>
  );
}

function Wifi() {
  return (
    <Svg width={16} height={12} viewBox="0 0 16 12">
      <Path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .4 10.4 10.4 0 0 0 .8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4Z" fill={simulator.statusText} />
      <Path d="M8 5.8c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.7 6.7 0 0 0 8 4a6.7 6.7 0 0 0-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3Z" fill={simulator.statusText} />
      <Path d="M8 9.3c.4 0 .8.2 1.1.4L8 11.6 6.9 9.7c.3-.2.7-.4 1.1-.4Z" fill={simulator.statusText} />
    </Svg>
  );
}

function Battery() {
  return (
    <Svg width={27} height={13} viewBox="0 0 27 13">
      <Rect x={0.5} y={0.5} width={23} height={12} rx={3.5} stroke={simulator.statusText} strokeOpacity={0.4} fill="none" />
      <Rect x={2} y={2} width={17} height={9} rx={2} fill={simulator.statusText} />
      <Path d="M25 4.5v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2Z" fill={simulator.statusText} fillOpacity={0.4} />
    </Svg>
  );
}

function HomeIndicator() {
  return (
    <View style={styles.homeArea} pointerEvents="none">
      <View style={styles.homeBar} />
    </View>
  );
}

/** Botones laterales del celular, dibujados por fuera de la pantalla. */
function SideButtons({ deviceId }: { deviceId: DeviceId }) {
  const left = deviceId === 'iphone' ? [{ top: 150, h: 32 }, { top: 210, h: 62 }, { top: 285, h: 62 }] : [];
  const right = deviceId === 'iphone' ? [{ top: 240, h: 96 }] : [{ top: 190, h: 52 }, { top: 280, h: 110 }];
  return (
    <>
      {left.map((b) => (
        <View key={`l${b.top}`} style={[styles.sideButton, styles.sideLeft, { top: b.top, height: b.h }]} />
      ))}
      {right.map((b) => (
        <View key={`r${b.top}`} style={[styles.sideButton, styles.sideRight, { top: b.top, height: b.h }]} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: simulator.toolbarGap,
    padding: simulator.margin,
    backgroundColor: simulator.pageColor,
    overflow: 'hidden',
  },
  glow: {
    position: 'absolute',
    width: 720,
    height: 720,
    borderRadius: 360,
    backgroundColor: simulator.pageGlow,
    // Solo en la web: desenfoque grande para que el violeta sea un halo y no un círculo.
    ...(Platform.OS === 'web' ? ({ filter: 'blur(140px)' } as object) : null),
  },
  toolbar: { height: simulator.toolbarHeight, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  segmented: {
    flexDirection: 'row',
    padding: spacing.xxs,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill },
  segmentOn: { backgroundColor: colors.surfacePressed },
  restart: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  restartPressed: { backgroundColor: colors.surfacePressed, transform: [{ scale: 0.97 }] },
  toolbarText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  toolbarTextOn: { color: colors.text },
  phone: {
    backgroundColor: simulator.bezelColor,
    borderWidth: 2,
    borderColor: simulator.frameColor,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: `0 0 0 1px ${simulator.frameHighlight}, 0 40px 120px rgba(0,0,0,0.6)` } as object)
      : null),
  },
  screen: { flex: 1, overflow: 'hidden', backgroundColor: colors.bg },
  sideButton: { position: 'absolute', width: 4, backgroundColor: simulator.frameColor },
  sideLeft: { left: -5, borderTopLeftRadius: 2, borderBottomLeftRadius: 2 },
  sideRight: { right: -5, borderTopRightRadius: 2, borderBottomRightRadius: 2 },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', zIndex: 1000 },
  camera: { position: 'absolute', left: '50%', backgroundColor: simulator.bezelColor },
  statusSide: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  statusLeftIos: { justifyContent: 'center', paddingRight: 70, paddingTop: 4 },
  statusLeftAndroid: { paddingLeft: 24, paddingTop: 2 },
  statusRight: { justifyContent: 'center', gap: 6 },
  statusRightIos: { paddingLeft: 70, paddingTop: 4 },
  statusRightAndroid: { justifyContent: 'flex-end', paddingRight: 20, paddingTop: 2 },
  statusTime: { fontFamily: simulator.systemFont, fontSize: 17, fontWeight: '600', color: simulator.statusText },
  statusTimeAndroid: { fontSize: 14, fontWeight: '500' },
  homeArea: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 34, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8, zIndex: 1000 },
  homeBar: { width: 140, height: 5, borderRadius: 3, backgroundColor: simulator.homeIndicator },
});
