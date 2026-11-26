import Constants from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

export type BiometricResult = { ok: true; simulated: boolean } | { ok: false; reason: 'cancelled' | 'unavailable' | 'failed' };

/** En la web y en Expo Go no hay Face ID real: se simula para poder mostrar el flujo. */
function mustSimulate() {
  return Platform.OS === 'web' || Constants.executionEnvironment === 'storeClient';
}

export async function authenticate(prompt: string): Promise<BiometricResult> {
  if (mustSimulate()) {
    await new Promise((r) => setTimeout(r, 1200));
    return { ok: true, simulated: true };
  }
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = hasHardware && (await LocalAuthentication.isEnrolledAsync());
    if (!enrolled) return { ok: false, reason: 'unavailable' };
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: prompt, cancelLabel: 'Ahora no' });
    if (res.success) return { ok: true, simulated: false };
    return { ok: false, reason: res.error === 'user_cancel' || res.error === 'system_cancel' ? 'cancelled' : 'failed' };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
