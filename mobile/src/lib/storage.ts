import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** Guardado seguro: SecureStore en el teléfono, localStorage en la web (solo para la demo). */
export const storage = {
  async get(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web') return globalThis.localStorage?.getItem(key) ?? null;
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string) {
    try {
      if (Platform.OS === 'web') globalThis.localStorage?.setItem(key, value);
      else await SecureStore.setItemAsync(key, value);
    } catch {
      // Si no se puede guardar, la sesión dura mientras la app esté abierta.
    }
  },
  async remove(key: string) {
    try {
      if (Platform.OS === 'web') globalThis.localStorage?.removeItem(key);
      else await SecureStore.deleteItemAsync(key);
    } catch {
      // Nada que hacer.
    }
  },
};
