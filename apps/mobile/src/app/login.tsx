import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/AppText";
import { Banner } from "@/components/Banner";
import { BigButton } from "@/components/BigButton";
import { NumberPad } from "@/components/NumberPad";
import { PinDots } from "@/components/PinDots";
import { Screen } from "@/components/Screen";
import type { RecentWorker } from "@/data/deviceRepository";
import { deviceRepository } from "@/db";
import { feedback } from "@/platform/feedback";
import { useSession } from "@/session";
import type { LoginError } from "@/session/service";
import { appendPhoneDigit, formatUsPhone, US_PHONE_DIGITS } from "@/session/phone";
import { space } from "@/theme/tokens";

const MAX_PIN = 6;
const MIN_PIN = 4;

type Step =
  | { kind: "who" }
  | { kind: "phone" }
  | { kind: "pin"; phone: string; name?: string; from: "who" | "phone" };

/**
 * Worker sign-in. A returning worker taps their name, then enters the PIN: switching workers
 * on a shared phone is 2 taps + PIN (FR-ADM-03 AC4). No OS keyboard anywhere (Law C-2).
 */
export default function LoginScreen() {
  const { t } = useTranslation();
  const status = useSession((s) => s.status);
  const workerLogin = useSession((s) => s.workerLogin);

  const [recent, setRecent] = useState<RecentWorker[]>([]);
  const [step, setStep] = useState<Step>({ kind: "who" });
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ reason: LoginError; minutes?: number } | null>(null);

  useEffect(() => {
    void deviceRepository.listRecentWorkers().then((workers) => {
      setRecent(workers);
      if (workers.length === 0) setStep({ kind: "phone" });
    });
  }, []);

  if (status !== "signedOut") return <Redirect href="/" />;

  async function signIn(forPhone: string) {
    setBusy(true);
    setError(null);
    let result: Awaited<ReturnType<typeof workerLogin>>;
    try {
      result = await workerLogin(forPhone, pin);
    } catch (e) {
      console.warn("worker login failed", e);
      result = { kind: "error", reason: "unexpected" };
    } finally {
      setBusy(false);
    }
    if (result.kind === "ok") {
      feedback.success();
      return;
    }
    feedback.error();
    setPin("");
    const minutes =
      result.retryAfterSeconds === undefined ? undefined : Math.ceil(result.retryAfterSeconds / 60);
    setError({ reason: result.reason, ...(minutes === undefined ? {} : { minutes }) });
  }

  function errorMessage(e: { reason: LoginError; minutes?: number }): string {
    switch (e.reason) {
      case "invalidCredentials":
        return t("login.invalidCredentials");
      case "pinLocked":
        return t("login.pinLocked", { minutes: e.minutes ?? 5 });
      case "deviceNotRegistered":
      case "notSetUp":
        return t("login.deviceNotRegistered");
      case "throttled":
        return t("common.throttled");
      case "noConnection":
        return t("common.noConnection");
      case "unexpected":
        return t("common.unexpectedError");
    }
  }

  /** Back always returns to the previous step, so a mistyped phone number can be fixed. */
  function backButton(to: "who" | "phone") {
    if (to === "who" && recent.length === 0) return null;
    return (
      <BigButton
        tone="secondary"
        label={t("common.back")}
        testID="back"
        onPress={() => {
          setStep({ kind: to });
          setPin("");
          if (to === "who") setPhone("");
          setError(null);
        }}
      />
    );
  }

  return (
    <Screen>
      {error !== null && <Banner message={errorMessage(error)} />}

      {step.kind === "who" && (
        <>
          <AppText variant="title" accessibilityRole="header">
            {t("login.title")}
          </AppText>
          {recent.map((w) => (
            <BigButton
              key={w.phone}
              label={w.fullName}
              testID={`worker-${w.phone}`}
              onPress={() => {
                setStep({ kind: "pin", phone: w.phone, name: w.fullName, from: "who" });
              }}
            />
          ))}
          <BigButton
            tone="secondary"
            label={t("login.someoneElse")}
            testID="someone-else"
            onPress={() => {
              setStep({ kind: "phone" });
            }}
          />
        </>
      )}

      {step.kind === "phone" && (
        <>
          <AppText variant="title" accessibilityRole="header">
            {t("login.enterPhone")}
          </AppText>
          <AppText variant="display" style={styles.entry} testID="phone-display">
            {formatUsPhone(phone) || " "}
          </AppText>
          <NumberPad
            onDigit={(d) => {
              setPhone((p) => appendPhoneDigit(p, d));
            }}
            onDelete={() => {
              setPhone((p) => p.slice(0, -1));
            }}
          />
          <BigButton
            label={t("login.enterPin")}
            disabled={phone.length !== US_PHONE_DIGITS}
            testID="phone-next"
            onPress={() => {
              setStep({ kind: "pin", phone, from: "phone" });
            }}
          />
          {backButton("who")}
        </>
      )}

      {step.kind === "pin" && (
        <>
          <AppText variant="title" accessibilityRole="header">
            {step.name === undefined ? t("login.enterPin") : t("login.pinFor", { name: step.name })}
          </AppText>
          <PinDots length={pin.length} />
          <NumberPad
            onDigit={(d) => {
              setPin((p) => (p.length >= MAX_PIN ? p : p + d));
            }}
            onDelete={() => {
              setPin((p) => p.slice(0, -1));
            }}
          />
          <View style={styles.actions}>
            <BigButton
              label={t("login.signIn")}
              disabled={busy || pin.length < MIN_PIN}
              testID="sign-in"
              onPress={() => void signIn(step.phone)}
            />
            {backButton(step.from)}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  entry: { textAlign: "center", paddingVertical: space.sm },
  actions: { gap: space.sm },
});
