import { StyleSheet, View } from 'react-native';

import { HelpList } from '@/components/beli/HelpList';
import { Beli } from '@/components/brand/Beli';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Screen } from '@/components/ui/Screen';
import { HELP_BEFORE_LOGIN } from '@/data/help';
import { spacing } from '@/theme/tokens';

/** La ayuda vive en Beli, también antes de iniciar sesión. */
export default function Ayuda() {
  return (
    <Screen>
      <BackButton />
      <View style={styles.head}>
        <Beli size={96} mood="idle" />
        <AppText variant="title">Hola, soy Beli</AppText>
        <AppText tone="muted">¿Qué te está pasando? Elegí una opción y te digo qué hacer.</AppText>
      </View>
      <HelpList topics={HELP_BEFORE_LOGIN} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.sm, paddingTop: spacing.md, paddingBottom: spacing.sm },
});
