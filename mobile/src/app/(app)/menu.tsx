import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChevronRightIcon } from '@/components/brand/Icons';
import { BottomNav } from '@/components/home/BottomNav';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useSession } from '@/state/session';
import { colors, radius, sizes, spacing } from '@/theme/tokens';

const ITEMS = ['Tu perfil', 'Seguridad y Face ID', 'Lo que Beli sabe de vos', 'Permisos de agentes'];

export default function Menu() {
  const { signOut } = useSession();
  const toast = useToast(sizes.nav + spacing.lg);
  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.content}>
          <AppText variant="title">Menú</AppText>
          <View style={styles.list}>
            {ITEMS.map((it) => (
              <Pressable
                key={it}
                onPress={() => soon(it)}
                accessibilityRole="button"
                accessibilityLabel={it}
                style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfacePressed }]}>
                <AppText>{it}</AppText>
                <ChevronRightIcon size={sizes.icon} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
          <Button variant="link" label="Cerrar sesión" onPress={signOut} />
        </View>
      </SafeAreaView>
      <View style={styles.nav}>
        <BottomNav active="menu" onUnavailable={soon} onQr={() => soon('Pagar con QR')} />
      </View>
      {toast.node}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.lg },
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: sizes.button,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
