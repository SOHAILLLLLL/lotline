# Manual Test Checklist

Checks that need a person, real hardware or a real place, which automated tests and the build session can't cover. Each item says what to do and what counts as a pass. Tick items off with the date and tester, and file a bug (with a regression test, Law E-6) for any failure.

**Status key:** ⬜ not done · ✅ passed · ❌ failed (link the issue)

---

## MT-01 — Dock app on a real phone (M0-10)

**Owner:** founder · **Status:** ⬜ not done · **Needed before:** M2 starts (receiving builds on this shell)

Automated coverage so far: 97 Jest tests, the Metro Android bundle compiles, and a browser preview ran end to end against the real API. None of that exercises native modules (SQLite, keystore, haptics) on hardware.

### Setup
1. Install the Android SDK (or use EAS: `npx eas-cli@latest build --profile development --platform android`).
2. Start the API on a machine the phone can reach: `make api-dev` (binds `0.0.0.0:8000`).
3. Create an owner and one dock worker (the dashboard, or `POST /auth/owner/signup` then `POST /users`).
4. From `apps/mobile`: `npx expo run:android`, with `EXPO_PUBLIC_API_URL=http://<computer-ip>:8000`.

Test on at least: **one mid-range Android** (≈ 4 GB RAM, 2021-era) and, if available, **one iPhone 11 or newer**.

### Functional checks
| # | Check | Pass when |
|---|---|---|
| 1.1 | First launch | Setup screen appears; migrations run (no database error banner) |
| 1.2 | Phone setup as owner | Login screen appears; the device shows in `GET /devices` with the label you typed |
| 1.3 | Owner session not kept | Audit log shows `auth.logout` for the owner right after `device.registered` |
| 1.4 | First worker sign-in | Phone pad → PIN → home shows name, facility and phone code |
| 1.5 | Kill and reopen the app | Home appears without signing in again, in under 3 s (NFR-PERF-02) |
| 1.6 | Switch worker | Back to "Who is working?"; your name is listed; name + PIN signs you in (2 taps + PIN) |
| 1.7 | Wrong PIN ×5 | 5th attempt shows the lockout message with minutes; correct PIN refused until it expires |
| 1.8 | Revoke the phone from the dashboard, then reopen the app | Setup screen with "This phone was disconnected…" |
| 1.9 | Reinstall the app | Phone asks to be set up again (keystore secrets are `THIS_DEVICE_ONLY`) |

### Offline checks (Law C-1)
| # | Check | Pass when |
|---|---|---|
| 2.1 | Airplane mode, then open the app while signed in | Home appears at once with the offline banner; no endless spinner |
| 2.2 | Turn signal back on, switch away and back to the app | Offline banner disappears (token renewed on foreground) |
| 2.3 | Weak signal: stand at the back of the walk-in cooler | Sign-in either works or shows "No signal…" within ~8 s; never hangs |
| 2.4 | Airplane mode, tap Switch worker | Worker is signed out on the phone immediately |

### Dock-condition checks (Laws C-3, C-4, C-6; NFR-UX)
| # | Check | Pass when |
|---|---|---|
| 3.1 | Gloves (insulated work gloves) | Every key and button can be hit first time; no mis-taps on neighbouring keys |
| 3.2 | Wet screen / wet gloves | Number pad still usable |
| 3.3 | Cold soak: phone in a ~34 °F cooler for 30 min, then use it there | App responsive; text readable |
| 3.4 | Bright daylight at the dock door | All text readable at full brightness |
| 3.5 | Haptics | Light tick on each key; distinct buzz on success and on error |
| 3.6 | One-handed, portrait | Sign-in and switch-worker possible with one thumb |
| 3.7 | Largest system font size | Nothing cut off; screens scroll |
| 3.8 | Screen reader (TalkBack / VoiceOver) | Keys read as "Digit 4"; PIN dots read "2 of 6 PIN digits entered"; errors are announced |

### Usability (NFR-UX-05)
| # | Check | Pass when |
|---|---|---|
| 4.1 | A dock worker who has never seen the app signs in after a 1-minute explanation | Done unaided, with gloves |

**Result:** _date · tester · devices · pass/fail per item · issues filed_

---

## Adding items
Add a new `MT-xx` section whenever a feature can't be fully verified automatically (camera scanning in M2, label printing in M6, FDA export review with a compliance advisor in M5). Link it from the story's row in `docs/06-sdlc/roadmap-and-backlog.md`.
