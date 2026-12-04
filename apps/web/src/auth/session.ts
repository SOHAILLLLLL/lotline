/**
 * Dashboard session (ADR-008).
 * - Access token: memory only (gone on reload; renewed from the refresh token).
 * - Refresh token + who is signed in: sessionStorage, so it ends when the tab closes. Production
 *   builds ship a strict CSP that blocks inline and third-party scripts.
 */
import type { TokenPair } from "@lotline/contracts";

export type Role = TokenPair["role"];

export interface SessionUser {
  userId: string;
  fullName: string;
  role: Role;
  facilityId: string;
}

export interface SessionState {
  user: SessionUser | null;
  /** True once we know whether a stored session is still valid (see AuthBootstrap). */
  ready: boolean;
}

interface Stored {
  refresh: string;
  user: SessionUser;
}

const STORAGE_KEY = "lotline.session";

function storage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null; // blocked storage: the session simply lasts until reload
  }
}

function load(): Stored | null {
  try {
    const raw = storage()?.getItem(STORAGE_KEY);
    if (raw == null) return null;
    const parsed = JSON.parse(raw) as Partial<Stored>;
    return typeof parsed.refresh === "string" && typeof parsed.user === "object"
      ? (parsed as Stored)
      : null;
  } catch {
    return null;
  }
}

function save(value: Stored | null): void {
  try {
    if (value === null) storage()?.removeItem(STORAGE_KEY);
    else storage()?.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage full or blocked: keep working in memory.
  }
}

let stored: Stored | null = load();
let accessToken: string | null = null;
let state: SessionState = { user: stored?.user ?? null, ready: stored === null };
const listeners = new Set<() => void>();

function publish(next: Partial<SessionState>): void {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

export const session = {
  getAccessToken: (): string | null => accessToken,
  getRefreshToken: (): string | null => stored?.refresh ?? null,
  getState: (): SessionState => state,

  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /** After sign-up or sign-in. */
  start(tokens: TokenPair): void {
    accessToken = tokens.access;
    stored = {
      refresh: tokens.refresh,
      user: {
        userId: tokens.user_id,
        fullName: tokens.full_name,
        role: tokens.role,
        facilityId: tokens.facility_id,
      },
    };
    save(stored);
    publish({ user: stored.user, ready: true });
  },

  /** After a refresh-token rotation. */
  renew(access: string, refresh: string): void {
    accessToken = access;
    if (stored !== null) {
      stored = { ...stored, refresh };
      save(stored);
    }
    publish({ ready: true });
  },

  /** We know the stored session's status but couldn't renew yet (no signal). */
  markReady(): void {
    publish({ ready: true });
  },

  clear(): void {
    accessToken = null;
    stored = null;
    save(null);
    publish({ user: null, ready: true });
  },

  /** Tests only: re-read storage as if the page had just loaded. */
  resetForTests(): void {
    stored = load();
    accessToken = null;
    state = { user: stored?.user ?? null, ready: stored === null };
  },
};
