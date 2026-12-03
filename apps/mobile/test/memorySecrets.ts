import type { SecretKey, SecretStore } from "@/platform/secrets";

export function createMemorySecrets(initial: Partial<Record<SecretKey, string>> = {}) {
  const values = new Map<SecretKey, string>(Object.entries(initial) as [SecretKey, string][]);
  const store: SecretStore = {
    get: (key) => Promise.resolve(values.get(key) ?? null),
    set: (key, value) => {
      values.set(key, value);
      return Promise.resolve();
    },
    remove: (key) => {
      values.delete(key);
      return Promise.resolve();
    },
  };
  return { store, values };
}
