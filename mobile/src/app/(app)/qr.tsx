import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import QRCode from 'react-native-qrcode-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CheckIcon, ChevronDownIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { ARS_PER_USDT, PAY_METHODS, QR_COUNTRIES, type QrCountry } from '@/data/qr';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { colors, motion, radius, sizes, spacing } from '@/theme/tokens';

type Tab = 'scan' | 'show';

/** Cuándo "lee" el visor el QR del comercio en la demo. */
const DETECT_AFTER = 4500;
/** Cada cuánto se renueva el QR para mostrar (seguridad). */
const QR_TTL = 30;

const local = (c: QrCountry, n: number) => `${c.symbol} ${formatNumber(n, c.decimals)}`;

/**
 * Pagar con QR. Escanear: el QR del comercio, en cualquier país donde belo acepta QR, con su tipo de cambio.
 * Mostrar QR: tu código para que lo lea el comercio, el subte o el colectivo, con el medio de pago que elijas.
 */
export default function Qr() {
  const [tab, setTab] = useState<Tab>('scan');
  useEffect(() => {
    ensureWorld().catch(() => undefined);
  }, []);

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top', 'bottom']} style={styles.flex}>
        <View style={styles.top}>
          <BackButton fallback="/inicio" />
          <View style={styles.tabs} accessibilityRole="tablist">
            {(['scan', 'show'] as Tab[]).map((t) => (
              <Pressable key={t} onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} style={[styles.tab, tab === t && styles.tabOn]}>
                <AppText variant="bodyStrong" tone={tab === t ? 'default' : 'muted'}>
                  {t === 'scan' ? 'Escanear' : 'Mostrar QR'}
                </AppText>
              </Pressable>
            ))}
          </View>
          <View style={styles.spacer} />
        </View>
        {tab === 'scan' ? <Scan /> : <Show />}
      </SafeAreaView>
    </View>
  );
}

// ── Escanear ─────────────────────────────────────────────────────────────────

function Scan() {
  const router = useRouter();
  const toast = useToast(sizes.button * 2);
  const { world } = useBeli();
  const [country, setCountry] = useState<QrCountry>(QR_COUNTRIES[0]);
  const [picker, setPicker] = useState(false);
  const [detected, setDetected] = useState(false);
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState(false);

  // Cada vez que cambia el país, el visor vuelve a buscar.
  useEffect(() => {
    const t = setTimeout(() => setDetected(true), DETECT_AFTER);
    return () => clearTimeout(t);
  }, [country]);

  const choose = (c: QrCountry) => {
    setCountry(c);
    setDetected(false);
    setDone(false);
    setPicker(false);
  };

  const isAr = country.id === 'ar';
  const amount = country.demo.amount;
  const usdt = amount / country.perUsdt;
  const have = isAr ? (world?.balances.ARS ?? 0) : (world?.balances.USD ?? 0);
  const enough = have >= (isAr ? amount : usdt);

  const pay = async () => {
    const auth = await authenticate(`Pagar ${local(country, amount)} en ${country.demo.merchant}`);
    if (!auth.ok) {
      if (auth.reason !== 'cancelled') toast.show('No pude confirmar con Face ID.');
      return;
    }
    setPaying(true);
    try {
      await beli.send({ currency: isAr ? 'ARS' : 'USD', amount: isAr ? amount : Math.round(usdt * 100) / 100, to: country.demo.merchant, via: `QR ${country.network}`, destination: country.name });
      setDone(true);
    } catch {
      toast.show('No pude hacer el pago. Probá de nuevo.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <View style={styles.flex}>
      <View style={styles.body}>
        <Pressable onPress={() => setPicker(true)} accessibilityRole="button" accessibilityLabel={`Tipo de cambio: ${country.name}, ${country.currency}. Cambiar`} style={styles.pill}>
          <AppText>{country.flag}</AppText>
          <AppText variant="bodyStrong">
            {country.name} · {country.currency}
          </AppText>
          <ChevronDownIcon size={16} color={colors.textMuted} />
        </Pressable>

        <Viewfinder active={!detected} />

        <AppText align="center">{detected ? 'QR leído' : 'Escaneá el QR del comercio'}</AppText>
        <AppText variant="caption" tone="muted" align="center">
          {isAr ? `${country.network}: pagás en pesos` : `${country.network}: pagás en ${country.currency} con tus dólares, a ${local(country, country.perUsdt)} por USDT`}
        </AppText>
      </View>

      {detected ? (
        <Animated.View entering={FadeIn.duration(motion.base)} style={styles.payCard}>
          {done ? (
            <>
              <AppText variant="title" align="center">
                ¡Pagaste {local(country, amount)}!
              </AppText>
              <AppText tone="muted" align="center">
                {country.demo.merchant} · quedó en tus movimientos
              </AppText>
              <Button variant="violet" label="Listo" onPress={() => router.dismissTo('/inicio')} />
            </>
          ) : (
            <>
              <AppText variant="caption" tone="muted">
                {country.demo.merchant}
              </AppText>
              <AppText variant="display">{local(country, amount)}</AppText>
              {!isAr ? (
                <AppText variant="caption" tone="muted">
                  Sale de tu cuenta ₮ {formatNumber(usdt, 2)} · ≈ $ {formatNumber(usdt * ARS_PER_USDT, 0)}
                </AppText>
              ) : null}
              {!enough ? (
                <AppText variant="caption" tone="danger">
                  No te alcanza el saldo.
                </AppText>
              ) : null}
              <View style={styles.payActions}>
                <View style={styles.flex}>
                  <Button variant="secondary" label="Cancelar" onPress={() => setDetected(false)} />
                </View>
                <View style={styles.flex}>
                  <Button variant="violet" label="Pagar" onPress={pay} loading={paying} disabled={!enough} accessibilityHint="Se confirma con Face ID" />
                </View>
              </View>
            </>
          )}
        </Animated.View>
      ) : null}

      <Sheet open={picker} onClose={() => setPicker(false)}>
        <View style={styles.sheetHead}>
          <AppText variant="title">Tipo de cambio</AppText>
          <AppText tone="muted">Visualizá el tipo de cambio de cada país donde podés pagar con QR</AppText>
        </View>
        <View style={styles.list}>
          {QR_COUNTRIES.map((c) => {
            const on = c.id === country.id;
            return (
              <Pressable key={c.id} onPress={() => choose(c)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[styles.option, on && styles.optionOn]}>
                <AppText style={styles.flag}>{c.flag}</AppText>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{c.name}</AppText>
                  <AppText variant="caption" tone="muted">
                    {c.network}
                  </AppText>
                </View>
                <View style={styles.rate}>
                  <AppText variant="caption">1 USDT = {local(c, c.perUsdt)}</AppText>
                  {c.id !== 'ar' ? (
                    <AppText variant="caption" tone="dim">
                      {c.symbol} 1 ≈ ARS {formatNumber(ARS_PER_USDT / c.perUsdt, ARS_PER_USDT / c.perUsdt < 10 ? 2 : 0)}
                    </AppText>
                  ) : null}
                </View>
                {on ? <CheckIcon size={16} color={colors.mint} /> : null}
              </Pressable>
            );
          })}
        </View>
        <AppText variant="caption" tone="dim">
          Cotizaciones estimadas: se confirman al pagar.
        </AppText>
      </Sheet>
      {toast.node}
    </View>
  );
}

/** Visor de la cámara: esquinas menta y una línea que barre de arriba abajo mientras busca. */
function Viewfinder({ active }: { active: boolean }) {
  const reduceMotion = useReducedMotion();
  const [size, setSize] = useState(0);
  const y = useSharedValue(0);
  useEffect(() => {
    if (!active || reduceMotion) return;
    y.value = 0;
    y.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => cancelAnimation(y);
  }, [active, reduceMotion, y]);
  const line = useAnimatedStyle(() => ({ transform: [{ translateY: y.value * Math.max(0, size - 4) }] }));
  const onLayout = (e: LayoutChangeEvent) => setSize(e.nativeEvent.layout.height);
  return (
    <View style={styles.finder} onLayout={onLayout} accessibilityLabel={active ? 'Visor de la cámara, buscando un código QR' : 'Código QR leído'}>
      {(['tl', 'tr', 'bl', 'br'] as const).map((k) => (
        <View key={k} style={[styles.corner, styles[k], !active && styles.cornerDone]} />
      ))}
      {active ? <Animated.View style={[styles.scanLine, line]} /> : null}
    </View>
  );
}

// ── Mostrar QR ───────────────────────────────────────────────────────────────

function Show() {
  const { world } = useBeli();
  const [method, setMethod] = useState(PAY_METHODS[0]);
  const [picker, setPicker] = useState(false);
  const [left, setLeft] = useState(QR_TTL);
  const [version, setVersion] = useState(1);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  // El código se renueva cada 30 segundos: una captura de pantalla no sirve para pagar.
  useEffect(() => {
    tick.current = setInterval(() => {
      setLeft((l) => {
        if (l > 1) return l - 1;
        setVersion((v) => v + 1);
        return QR_TTL;
      });
    }, 1000);
    return () => {
      if (tick.current) clearInterval(tick.current);
    };
  }, []);

  const handle = world?.profile.handle ?? '$antogisegon';
  const value = `https://belo.app/pay?to=${encodeURIComponent(handle)}&with=${method.id}&v=${version}`;

  return (
    <View style={[styles.flex, styles.body]}>
      <AppText variant="title" align="center" style={styles.showTitle}>
        Acercá tu QR al lector
      </AppText>
      <View style={styles.qrCard} accessibilityLabel={`Tu código QR para pagar con ${method.title}`}>
        <QRCode value={value} size={220} color="#050507" backgroundColor="#FFFFFF" />
      </View>
      <AppText variant="caption" tone="dim" align="center">
        Se renueva en {left} s
      </AppText>

      <Pressable onPress={() => setPicker(true)} accessibilityRole="button" accessibilityLabel={`Pagás con ${method.title}. Cambiar`} style={styles.method}>
        <View style={styles.flex}>
          <AppText variant="caption" tone="muted">
            Pagás con
          </AppText>
          <AppText variant="bodyStrong">{method.title}</AppText>
          <AppText variant="caption" tone="muted">
            {method.detail}
          </AppText>
        </View>
        <ChevronDownIcon size={sizes.icon} color={colors.textMuted} />
      </Pressable>

      <View style={styles.chips}>
        {['Comercios', 'Subte', 'Colectivos'].map((c) => (
          <View key={c} style={styles.chip}>
            <AppText variant="caption">{c}</AppText>
          </View>
        ))}
      </View>
      <AppText variant="caption" tone="muted" align="center">
        Pagá en comercios, el subte y los colectivos de Argentina.
      </AppText>

      <Sheet open={picker} onClose={() => setPicker(false)}>
        <AppText variant="title">¿Con qué pagás?</AppText>
        <View style={styles.list}>
          {PAY_METHODS.map((m) => {
            const on = m.id === method.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => {
                  setMethod(m);
                  setPicker(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[styles.option, on && styles.optionOn]}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{m.title}</AppText>
                  <AppText variant="caption" tone="muted">
                    {m.detail}
                  </AppText>
                </View>
                {on ? <CheckIcon size={16} color={colors.mint} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}

const CORNER = 34;
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing.xs },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface },
  tab: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill },
  tabOn: { backgroundColor: colors.surfacePressed },
  spacer: { width: sizes.iconButton },
  body: { alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  pill: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, height: 40, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  finder: { width: '78%', aspectRatio: 1, marginVertical: spacing.md, borderRadius: radius.lg, backgroundColor: 'rgba(255,255,255,0.04)', overflow: 'hidden' },
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: colors.mint },
  cornerDone: { borderColor: colors.white },
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: radius.lg },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: radius.lg },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: radius.lg },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: radius.lg },
  scanLine: { position: 'absolute', left: '8%', right: '8%', top: 0, height: 3, borderRadius: 2, backgroundColor: colors.mint, opacity: 0.9 },
  payCard: { position: 'absolute', left: spacing.md, right: spacing.md, bottom: spacing.md, gap: spacing.xs, padding: spacing.lg, borderRadius: radius.lg + 4, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  payActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  sheetHead: { gap: spacing.xs },
  list: { gap: spacing.xs },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.transparent },
  optionOn: { borderColor: colors.mint },
  flag: { fontSize: 24, lineHeight: 30 },
  rate: { alignItems: 'flex-end' },
  showTitle: { marginTop: spacing.sm },
  qrCard: { padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.white },
  method: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  chips: { flexDirection: 'row', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderStrong },
});
