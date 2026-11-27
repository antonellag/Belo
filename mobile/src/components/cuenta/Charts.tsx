import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import type { MonthlyIncome } from '@/data/types';
import { formatNumber } from '@/lib/format';
import { colors, fonts, motion } from '@/theme/tokens';

/** Anillo con el porcentaje de cuánto te conoce Beli. Es la animación protagonista de la pantalla: se llena al entrar. */
export function KnownDonut({ pct }: { pct: number }) {
  const size = 64;
  const stroke = 7;
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const start = Date.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / motion.slow);
      setShown(pct * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pct]);

  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel={`Te conozco un ${pct}%`}>
      {/* Girado un cuarto para que el anillo arranque arriba. */}
      <Svg width={size} height={size} style={styles.donutStart}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfacePressed} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.mint}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${(length * shown) / 100} ${length}`}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <AppText variant="bodyStrong">{pct}%</AppText>
      </View>
    </View>
  );
}

/** Barras de ingresos por mes en dólares, con una línea punteada en tu gasto mensual. Los meses que no cubren el doble del gasto van en ámbar. */
export function IncomeChart({ months, spendUsd }: { months: MonthlyIncome[]; spendUsd: number }) {
  const W = 340;
  const H = 150;
  const top = 16;
  const bottom = 22;
  const barW = 26;
  const max = Math.max(...months.map((m) => m.usd)) * 1.1;
  const slot = W / months.length;
  const y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  const label = { fontFamily: fonts.regular, fontSize: 10 };

  return (
    <View
      accessible
      accessibilityLabel={`Ingresos de ${months[0]?.month} a ${months[months.length - 1]?.month} en dólares: ${months
        .map((m) => `${m.month} ${formatNumber(m.usd, 0)}`)
        .join(', ')}. Tu gasto mensual es de ${formatNumber(spendUsd, 0)}.`}>
      <Svg width="100%" style={{ aspectRatio: W / H }} viewBox={`0 0 ${W} ${H}`}>
        {months.map((m, i) => {
          const x = i * slot + (slot - barW) / 2;
          return (
            <Rect key={m.month} x={x} y={y(m.usd)} width={barW} height={y(0) - y(m.usd)} rx={9} fill={m.usd < spendUsd * 2 ? colors.amber : colors.violet} />
          );
        })}
        {months.map((m, i) => {
          const cx = i * slot + slot / 2;
          return (
            <SvgText key={`v${m.month}`} x={cx} y={y(m.usd) - 5} textAnchor="middle" fill={colors.text} {...label} fontFamily={fonts.medium}>
              {formatNumber(m.usd, 0)}
            </SvgText>
          );
        })}
        {months.map((m, i) => (
          <SvgText key={`m${m.month}`} x={i * slot + slot / 2} y={H - 6} textAnchor="middle" fill={colors.textMuted} {...label}>
            {m.month}
          </SvgText>
        ))}
        <Line x1={0} x2={W} y1={y(spendUsd)} y2={y(spendUsd)} stroke={colors.mint} strokeWidth={1.5} strokeDasharray="4 4" />
        <SvgText x={W - 2} y={y(spendUsd) - 5} textAnchor="end" fill={colors.mint} {...label} fontFamily={fonts.medium}>
          {`Tu gasto: ${formatNumber(spendUsd, 0)}`}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  donutStart: { transform: [{ rotate: '-90deg' }] },
});
