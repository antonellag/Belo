import { useState, type ReactNode } from 'react';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BeloLogo } from '@/components/brand/BeloLogo';
import { CheckIcon, ChevronDownIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { BENEFITS, BRANDS, CATEGORIES, PAY_METHOD_LABEL, type Benefit, type PayMethodId } from '@/data/benefits';
import { colors, radius, spacing } from '@/theme/tokens';

type FilterKey = 'category' | 'method' | 'brand';
type Filters = { category: string | null; method: PayMethodId | null; brand: string | null };

const FILTER_TITLE: Record<FilterKey, string> = { category: 'Categoría', method: 'Método de pago', brand: 'Marcas' };

/**
 * Beneficios: filtros por categoría, método de pago y marca, y la lista de descuentos.
 * Devuelve dos partes: `content` va dentro de la lista que se desplaza y `sheets` al nivel de la pantalla
 * (si no, la barra de abajo tapa las hojas).
 */
export function useBenefits(onUse: (b: Benefit) => void): { content: ReactNode; sheets: ReactNode; open: (id: string) => void } {
  const [filters, setFilters] = useState<Filters>({ category: null, method: null, brand: null });
  const [picker, setPicker] = useState<FilterKey | null>(null);
  const [detail, setDetail] = useState<Benefit | null>(null);

  const list = BENEFITS.filter((b) => (!filters.category || b.category === filters.category) && (!filters.method || b.method === filters.method) && (!filters.brand || b.brand === filters.brand));
  const options: Record<FilterKey, { value: string; label: string }[]> = {
    category: CATEGORIES.map((c) => ({ value: c, label: c })),
    method: (Object.keys(PAY_METHOD_LABEL) as PayMethodId[]).map((m) => ({ value: m, label: PAY_METHOD_LABEL[m] })),
    brand: BRANDS.map((b) => ({ value: b, label: b })),
  };
  const chipLabel = (k: FilterKey) => {
    const v = filters[k];
    if (!v) return FILTER_TITLE[k];
    return k === 'method' ? PAY_METHOD_LABEL[v as PayMethodId] : v;
  };
  const anyFilter = !!(filters.category || filters.method || filters.brand);

  const content = (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {(['category', 'method', 'brand'] as FilterKey[]).map((k) => (
          <Pressable key={k} onPress={() => setPicker(k)} accessibilityRole="button" accessibilityLabel={`Filtrar por ${FILTER_TITLE[k].toLowerCase()}: ${chipLabel(k)}`} style={[styles.chip, filters[k] && styles.chipOn]}>
            <AppText variant="caption" tone={filters[k] ? 'inverse' : 'default'}>
              {chipLabel(k)}
            </AppText>
            <ChevronDownIcon size={14} color={filters[k] ? colors.mintInk : colors.textMuted} />
          </Pressable>
        ))}
        {anyFilter ? (
          <Pressable onPress={() => setFilters({ category: null, method: null, brand: null })} accessibilityRole="button" style={styles.clear}>
            <AppText variant="caption" tone="mint">
              Limpiar
            </AppText>
          </Pressable>
        ) : null}
      </ScrollView>

      <AppText variant="caption" tone="muted">
        {list.length} {list.length === 1 ? 'beneficio' : 'beneficios'}
      </AppText>

      <View style={styles.list}>
        {list.map((b) => (
          <Pressable key={b.id} onPress={() => setDetail(b)} accessibilityRole="button" accessibilityLabel={`${b.brand}: ${b.discount} ${b.title}. ${b.when}. Con ${PAY_METHOD_LABEL[b.method]}`} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
            <BrandLogo benefit={b} />
            <View style={styles.flex}>
              <AppText variant="caption" tone="muted">
                {b.brand} · {b.category}
              </AppText>
              <AppText variant="bodyStrong">
                <AppText variant="bodyStrong" tone="mint">
                  {b.discount}
                </AppText>{' '}
                {b.title}
              </AppText>
              <AppText variant="caption" tone="muted">
                {b.when} · {PAY_METHOD_LABEL[b.method]}
              </AppText>
            </View>
          </Pressable>
        ))}
        {!list.length ? <AppText tone="muted">No hay beneficios con esos filtros.</AppText> : null}
      </View>

      <AppText variant="caption" tone="dim">
        Beneficios de ejemplo para la demo.
      </AppText>
    </View>
  );

  const sheets = (
    <>
      <Sheet open={!!picker} onClose={() => setPicker(null)}>
        {picker ? (
          <>
            <AppText variant="title">{FILTER_TITLE[picker]}</AppText>
            <ScrollView style={styles.sheetList} contentContainerStyle={styles.sheetItems}>
              {[{ value: '', label: 'Todos' }, ...options[picker]].map((o) => {
                const on = (filters[picker] ?? '') === o.value;
                return (
                  <Pressable
                    key={o.value || 'all'}
                    onPress={() => {
                      setFilters((f) => ({ ...f, [picker]: o.value || null }));
                      setPicker(null);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    style={[styles.option, on && styles.optionOn]}>
                    <AppText style={styles.flex}>{o.label}</AppText>
                    {on ? <CheckIcon size={16} color={colors.mint} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        ) : null}
      </Sheet>

      <Sheet open={!!detail} onClose={() => setDetail(null)}>
        {detail ? (
          <>
            <View style={styles.detailHead}>
              <BrandLogo benefit={detail} />
              <View style={styles.flex}>
                <AppText variant="caption" tone="muted">
                  {detail.brand}
                </AppText>
                <AppText variant="title">
                  {detail.discount} {detail.title}
                </AppText>
              </View>
            </View>
            <View style={styles.facts}>
              <Fact label="Cuándo" value={detail.when} />
              <Fact label="Pagando con" value={PAY_METHOD_LABEL[detail.method]} />
              {detail.cap ? <Fact label="Tope" value={detail.cap.replace(/^Tope /, '')} /> : null}
            </View>
            <AppText variant="caption" tone="muted">
              {detail.conditions}
            </AppText>
            <Button
              variant="violet"
              label={detail.method === 'qr' ? 'Pagar con QR' : 'Usar beneficio'}
              onPress={() => {
                const b = detail;
                setDetail(null);
                onUse(b);
              }}
            />
          </>
        ) : null}
      </Sheet>
    </>
  );

  const open = (id: string) => setDetail(BENEFITS.find((b) => b.id === id) ?? null);
  return { content, sheets, open };
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant="caption">{value}</AppText>
    </View>
  );
}

/** Logo real de la marca sobre fondo blanco; si no hay o no carga, el emoji sobre el color de la marca. */
function BrandLogo({ benefit: b }: { benefit: Benefit }) {
  const [failed, setFailed] = useState(false);
  if (b.own) {
    return (
      <View style={[styles.brandBox, { backgroundColor: b.color }]} aria-hidden>
        <BeloLogo width={42} />
      </View>
    );
  }
  if (b.site && !failed) {
    return (
      <View style={[styles.brandBox, styles.logoBox]} aria-hidden>
        <Image source={{ uri: `https://www.google.com/s2/favicons?domain=${b.site}&sz=256` }} style={styles.logo} contentFit="contain" onError={() => setFailed(true)} />
      </View>
    );
  }
  return (
    <View style={[styles.brandBox, { backgroundColor: b.color }]}>
      <AppText style={styles.emoji}>{b.emoji}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  flex: { flex: 1, minWidth: 0 },
  chips: { gap: spacing.xs, alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  chipOn: { backgroundColor: colors.mint, borderColor: colors.mint },
  clear: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  list: { gap: spacing.sm },
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surface },
  pressed: { backgroundColor: colors.surfacePressed },
  brandBox: { width: 56, height: 56, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 26, lineHeight: 32 },
  logoBox: { backgroundColor: colors.white },
  logo: { width: 38, height: 38, borderRadius: 8 },
  sheetList: { maxHeight: 360 },
  sheetItems: { gap: spacing.xs },
  option: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.transparent },
  optionOn: { borderColor: colors.mint },
  detailHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  facts: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  fact: { flexDirection: 'row', justifyContent: 'space-between' },
});
