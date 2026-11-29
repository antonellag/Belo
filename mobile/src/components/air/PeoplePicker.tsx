import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AirRadar } from '@/components/air/AirParts';
import { CheckIcon, CloseIcon } from '@/components/brand/Icons';
import { UserAvatar } from '@/components/brand/UserAvatar';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { air, locate, tagOf, type AirPerson, type NearbyPerson } from '@/lib/airRelay';
import { colors, noFocusRing, radius, sizes, spacing } from '@/theme/tokens';

export type Picked = AirPerson & { via: 'air' | 'belotag'; known: boolean };

/**
 * Con quién: la gente que tiene Beli Air abierto cerca tuyo (por ubicación, como los comercios cercanos de
 * Mercado Pago), o el plan B: buscar a alguien por su belotag aunque no esté cerca.
 */
export function PeoplePicker({ me, mode, single, onDone, onClose }: { me: AirPerson; mode: 'air' | 'belotag'; single?: boolean; onDone: (people: Picked[]) => void; onClose: () => void }) {
  const [tab, setTab] = useState(mode);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [near, setNear] = useState<NearbyPerson[]>([]);
  const [status, setStatus] = useState<'locating' | 'searching' | 'error'>('locating');
  const [error, setError] = useState<string | null>(null);
  const [tag, setTag] = useState('');
  const [looking, setLooking] = useState(false);
  const [tagMsg, setTagMsg] = useState<string | null>(null);
  const alive = useRef(true);

  // Beli Air: cada 3 segundos manda la ubicación y trae quién está cerca. Al salir, deja de aparecer.
  useEffect(() => {
    if (tab !== 'air') return;
    alive.current = true;
    let t: ReturnType<typeof setTimeout> | null = null;
    const loop = async () => {
      try {
        // Sin permiso de ubicación igual se busca: por la misma Wi-Fi.
        let pos: { lat?: number; lng?: number; acc?: number } = {};
        let geoError: string | null = null;
        try {
          pos = await locate();
        } catch (e) {
          geoError = e instanceof Error ? e.message : null;
        }
        const people = await air.nearby(me, pos);
        if (!alive.current) return;
        setNear(people);
        setStatus('searching');
        setError(geoError);
      } catch (e) {
        if (!alive.current) return;
        setStatus('error');
        setError(e instanceof Error ? e.message : 'No pude buscar a la gente cerca.');
      }
      if (alive.current) t = setTimeout(loop, 3000);
    };
    void loop();
    return () => {
      alive.current = false;
      if (t) clearTimeout(t);
      void air.leave(me);
    };
  }, [tab, me]);

  const toggle = (p: AirPerson, via: Picked['via'], known = true) =>
    setPicked((list) => (list.some((x) => x.tag === p.tag) ? list.filter((x) => x.tag !== p.tag) : single ? [{ ...p, via, known }] : [...list, { ...p, via, known }]));

  const search = async () => {
    const t = tagOf(tag.trim());
    if (t.length < 2) return;
    if (t === me.tag) return setTagMsg('Ese es tu belotag.');
    setLooking(true);
    setTagMsg(null);
    try {
      const found = await air.lookup(me, t);
      if (found) {
        if (!picked.some((x) => x.tag === found.tag)) toggle(found, 'belotag');
        setTag('');
      } else {
        // Igual se puede mandar: le llega a su Beli cuando la abra.
        toggle({ tag: t, name: `$${t}` }, 'belotag', false);
        setTag('');
        setTagMsg(`$${t} todavía no abrió Beli. Le llega cuando la abra.`);
      }
    } catch (e) {
      setTagMsg(e instanceof Error ? e.message : 'No pude buscar ese belotag.');
    } finally {
      setLooking(false);
    }
  };

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.top}>
          <AppText variant="bodyStrong">{single ? '¿A quién?' : '¿Con quién?'}</AppText>
          <Pressable onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel="Cerrar">
            <CloseIcon size={20} />
          </Pressable>
        </View>
        <View style={styles.tabs}>
          {(['air', 'belotag'] as const).map((k) => (
            <Pressable key={k} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}>
              <AppText variant="caption" tone={tab === k ? 'default' : 'muted'}>
                {k === 'air' ? 'Beli Air · cerca' : 'Por belotag'}
              </AppText>
            </Pressable>
          ))}
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {tab === 'air' ? (
            <>
              <View style={styles.radar}>
                <AirRadar size={170} found={near.length > 0} />
                <AppText tone="muted" align="center">
                  {status === 'locating' ? 'Buscando dónde estás…' : status === 'error' ? error : near.length ? 'Tocá a quién querés sumar.' : 'Pedile a la otra persona que abra Beli Air en su celular. Aparece acá en unos segundos. Si están en la misma Wi-Fi, mejor.'}
                </AppText>
              </View>
              {near.map((p) => (
                <PersonRow key={p.tag} person={p} detail={`$${p.tag} · ${p.meters < 20 ? 'a pocos metros' : `a ${p.meters} m`}`} on={picked.some((x) => x.tag === p.tag)} onPress={() => toggle(p, 'air')} />
              ))}
              {status === 'searching' && error && !near.length ? (
                <AppText variant="caption" tone="dim" align="center">
                  {error}
                </AppText>
              ) : null}
              {status === 'error' || (status === 'searching' && !near.length) ? <Button label="Buscar por belotag" variant="secondary" onPress={() => setTab('belotag')} /> : null}
            </>
          ) : (
            <>
              <AppText tone="muted">Si no está cerca, o no la encuentra por ubicación, buscala por su belotag. A su Beli le llega el pedido y le avisa.</AppText>
              <View style={styles.searchRow}>
                <TextInput
                  value={tag}
                  onChangeText={setTag}
                  placeholder="$belotag"
                  placeholderTextColor={colors.textDim}
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={search}
                  returnKeyType="search"
                  style={[styles.input, noFocusRing]}
                  accessibilityLabel="Belotag"
                />
                <Button label={looking ? '…' : 'Sumar'} onPress={search} disabled={looking || tagOf(tag).length < 2} />
              </View>
              {tagMsg ? (
                <AppText variant="caption" tone="dim">
                  {tagMsg}
                </AppText>
              ) : null}
            </>
          )}
          {picked.length ? (
            <View style={styles.picked}>
              <AppText variant="caption" tone="dim">
                Elegidos
              </AppText>
              {picked.map((p) => (
                <PersonRow key={p.tag} person={p} detail={`$${p.tag} · ${p.via === 'air' ? 'cerca' : 'por belotag'}`} on onPress={() => toggle(p, p.via)} />
              ))}
            </View>
          ) : null}
        </ScrollView>
        <View style={styles.footer}>
          <Button label={picked.length ? `Listo · ${picked.length} ${picked.length === 1 ? 'persona' : 'personas'}` : 'Elegí al menos una persona'} onPress={() => onDone(picked)} disabled={!picked.length} />
        </View>
      </SafeAreaView>
    </View>
  );
}

function PersonRow({ person, detail, on, onPress }: { person: AirPerson; detail: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, on && styles.rowOn, pressed && styles.pressed]} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
      <UserAvatar size={40} label={`Foto de ${person.name}`} />
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{person.name}</AppText>
        <AppText variant="caption" tone="dim">
          {detail}
        </AppText>
      </View>
      <View style={[styles.check, on && styles.checkOn]}>{on ? <CheckIcon size={14} color={colors.bg} /> : null}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 50, backgroundColor: colors.bg },
  safe: { flex: 1 },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  close: { width: sizes.iconButton, height: sizes.iconButton, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  tabs: { flexDirection: 'row', marginHorizontal: spacing.lg, padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.xs, borderRadius: radius.pill },
  tabOn: { backgroundColor: colors.surfacePressed },
  body: { padding: spacing.lg, gap: spacing.sm },
  radar: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  searchRow: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  input: { flex: 1, height: sizes.field, paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, color: colors.text, fontSize: 16 },
  picked: { gap: spacing.xs, marginTop: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  rowOn: { borderColor: colors.mint },
  pressed: { opacity: 0.8 },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.mint, borderColor: colors.mint },
  footer: { padding: spacing.lg },
});
