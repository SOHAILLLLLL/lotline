/**
 * Secrets live only in the OS keystore (Keychain / Android Keystore), never in SQLite or logs
 * (Law F-1). THIS_DEVICE_ONLY: secrets are not restored onto another phone from a backup, so a
 * copied backup can't impersonate this registered device.
 */
import * as SecureStore from "expo-secure-store";

export type SecretKey = "deviceId" | "deviceSecret" | "workerRefresh";

export interface SecretStore {
  get(key: SecretKey): Promise<string | null>;
  set(key: SecretKey, value: string): Promise<void>;
  remove(key: SecretKey): Promise<void>;
}

const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};
const storageKey = (key: SecretKey): string => `lotline.${key}`;

export const secretStore: SecretStore = {
  get: (key) => SecureStore.getItemAsync(storageKey(key), options),
  set: (key, value) => SecureStore.setItemAsync(storageKey(key), value, options),
  remove: (key) => SecureStore.deleteItemAsync(storageKey(key), options),
};
