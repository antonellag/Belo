import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { formatNumber } from '@/lib/format';
import { colors, noFocusRing, radius, sizes, spacing } from '@/theme/tokens';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export type NewGoal = { name: string; targetUsd: number; dueDate?: string; monthlyUsd?: number };

/** Los próximos 18 meses, para elegir la fecha de la meta. */
function nextMonths(today: string) {
  const y = Number(today.slice(0, 4));
  const m = Number(today.slice(5, 7)) - 1;
  return Array.from({ length: 18 }, (_, i) => {
    const k = m + i + 1;
    const yy = y + Math.floor(k / 12);
    const mm = (k % 12) + 1;
    return { iso: `${yy}-${String(mm).padStart(2, '0')}-28`, label: `${MONTHS[mm - 1]} ${String(yy).slice(2)}`, months: i + 1 };
  });
}

const num = (t: string) => Number(t.replace(/\./g, '').replace(',', '.')) || 0;

/**
 * Nueva meta: la carga la persona (Beli no inventa metas). Elige el monto y cómo juntarlo:
 * de a poco (cuánto por mes) o para una fecha (Beli reparte lo que falta en los meses que quedan).
 * Así queda armada la orden de lo que Beli tiene que separar cada vez que cobra.
 */
export function NewGoalSheet({ open, today, onClose, onSave }: { open: boolean; today: string; onClose: () => void; onSave: (g: NewGoal) => Promise<void> }) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<'monthly' | 'date'>('monthly');
  const [perMonth, setPerMonth] = useState('');
  const [due, setDue] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const months = nextMonths(today);
  const target = num(amount);
  const each = num(perMonth);
  const dueInfo = months.find((m) => m.iso === due);
  const summary =
    target > 0
      ? mode === 'monthly'
        ? each > 0
          ? `Separo USD ${formatNumber(each, 0)} por mes: la juntás en unos ${Math.ceil(target / each)} meses.`
          : 'Decime cuánto querés separar por mes.'
        : dueInfo
          ? `Separo unos USD ${formatNumber(Math.ceil(target / dueInfo.months / 10) * 10, 0)} por mes hasta ${dueInfo.label}.`
          : 'Elegí para cuándo la querés.'
      : '';
  const valid = name.trim().length > 1 && target > 0 && (mode === 'monthly' ? each > 0 : !!due);

  const save = async () => {
    if (!valid) return;
    setSaving(true);
    setError(null);
    try {
      await onSave({ name: name.trim(), targetUsd: target, ...(mode === 'monthly' ? { monthlyUsd: each } : { dueDate: due! }) });
      setName('');
      setAmount('');
      setPerMonth('');
      setDue(null);
    } catch {
      setError('No pude guardar la meta. Probá de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose}>
      <View style={styles.root}>
        <AppText variant="title">Nueva meta</AppText>
        <TextInput value={name} onChangeText={setName} placeholder="¿Qué querés lograr? (ej.: cambiar el celu)" placeholderTextColor={colors.textDim} style={[styles.input, noFocusRing]} accessibilityLabel="Nombre de la meta" maxLength={60} />
        <TextInput value={amount} onChangeText={(t) => setAmount(t.replace(/[^\d,]/g, ''))} placeholder="¿Cuánto necesitás? En dólares" placeholderTextColor={colors.textDim} keyboardType="decimal-pad" style={[styles.input, noFocusRing]} accessibilityLabel="Monto en dólares" />
        <AppText variant="bodyStrong">¿Cómo la juntamos?</AppText>
        <View style={styles.modes}>
          {(
            [
              ['monthly', 'De a poco', 'Un monto fijo por mes'],
              ['date', 'Para una fecha', 'Beli calcula cuánto por mes'],
            ] as const
          ).map(([k, t, d]) => (
            <Pressable key={k} onPress={() => setMode(k)} style={[styles.mode, mode === k && styles.modeOn]} accessibilityRole="radio" accessibilityState={{ selected: mode === k }}>
              <AppText variant="bodyStrong" tone={mode === k ? 'mint' : 'default'}>
                {t}
              </AppText>
              <AppText variant="caption" tone="dim">
                {d}
              </AppText>
            </Pressable>
          ))}
        </View>
        {mode === 'monthly' ? (
          <TextInput value={perMonth} onChangeText={(t) => setPerMonth(t.replace(/[^\d,]/g, ''))} placeholder="¿Cuánto por mes? En dólares" placeholderTextColor={colors.textDim} keyboardType="decimal-pad" style={[styles.input, noFocusRing]} accessibilityLabel="Cuánto por mes" />
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {months.map((m) => (
              <Pressable key={m.iso} onPress={() => setDue(m.iso)} style={[styles.chip, due === m.iso && styles.chipOn]} accessibilityRole="radio" accessibilityState={{ selected: due === m.iso }}>
                <AppText variant="caption" tone={due === m.iso ? 'mint' : 'default'}>
                  {m.label}
                </AppText>
              </Pressable>
            ))}
          </ScrollView>
        )}
        {summary ? (
          <AppText variant="caption" tone="muted">
            {summary}
          </AppText>
        ) : null}
        {error ? (
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
        ) : null}
        <Button label={saving ? 'Guardando…' : 'Guardar meta'} onPress={save} disabled={!valid || saving} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  input: { height: sizes.field, paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.bg, color: colors.text, fontSize: 16, borderWidth: 1, borderColor: colors.border },
  modes: { flexDirection: 'row', gap: spacing.xs },
  mode: { flex: 1, padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, gap: 2 },
  modeOn: { borderColor: colors.mint },
  chips: { gap: spacing.xs, paddingVertical: 2 },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border },
  chipOn: { borderColor: colors.mint },
});
