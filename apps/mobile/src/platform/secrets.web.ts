/**
 * Browser preview only (`expo start --web`, design screenshots). There is no secure keystore in
 * a browser, so secrets are kept in memory and vanish on reload. The dock app ships on iOS and
 * Android only.
 */
import type { SecretKey, SecretStore } from "./secrets";

export type { SecretKey, SecretStore } from "./secrets";

const memory = new Map<SecretKey, string>();

export const secretStore: SecretStore = {
  get: (key) => Promise.resolve(memory.get(key) ?? null),
  set: (key, value) => {
    memory.set(key, value);
    return Promise.resolve();
  },
  remove: (key) => {
    memory.delete(key);
    return Promise.resolve();
  },
};
