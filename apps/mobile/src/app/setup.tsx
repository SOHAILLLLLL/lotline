import { Redirect } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { AppText } from "@/components/AppText";
import { Banner } from "@/components/Banner";
import { BigButton } from "@/components/BigButton";
import { Screen } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { feedback } from "@/platform/feedback";
import { useSession } from "@/session";
import type { SetupError } from "@/session/service";

const errorKey = {
  invalidCredentials: "setup.invalidCredentials",
  notAllowed: "setup.notAllowed",
  throttled: "common.throttled",
  noConnection: "common.noConnection",
  unexpected: "common.unexpectedError",
} as const satisfies Record<SetupError, string>;

/** One-time phone registration by an owner or manager (FR-ADM-03). */
export default function SetupScreen() {
  const { t } = useTranslation();
  const status = useSession((s) => s.status);
  const wasRevoked = useSession((s) => s.deviceWasRevoked);
  const registerDevice = useSession((s) => s.registerDevice);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SetupError | null>(null);
  const [facilities, setFacilities] = useState<{ id: string; name: string }[]>([]);

  if (status !== "needsSetup") return <Redirect href="/" />;

  async function submit(facilityId?: string) {
    setBusy(true);
    setError(null);
    let result: Awaited<ReturnType<typeof registerDevice>>;
    try {
      result = await registerDevice({
        email: email.trim(),
        password,
        label,
        ...(facilityId === undefined ? {} : { facilityId }),
      });
    } catch (e) {
      console.warn("device setup failed", e);
      result = { kind: "error", reason: "unexpected" };
    } finally {
      setBusy(false);
    }
    if (result.kind === "chooseFacility") {
      setFacilities(result.facilities);
    } else if (result.kind === "error") {
      feedback.error();
      setError(result.reason);
    } else {
      feedback.success();
    }
  }

  return (
    <Screen>
      <AppText variant="title" accessibilityRole="header">
        {t("setup.title")}
      </AppText>
      {wasRevoked && <Banner tone="warning" message={t("setup.revoked")} />}
      <AppText>{t("setup.intro")}</AppText>
      {error !== null && <Banner message={t(errorKey[error])} />}

      {facilities.length > 0 ? (
        <>
          <AppText variant="label">{t("setup.chooseFacility")}</AppText>
          {facilities.map((f) => (
            <BigButton
              key={f.id}
              label={f.name}
              disabled={busy}
              onPress={() => void submit(f.id)}
            />
          ))}
        </>
      ) : (
        <>
          <TextField
            label={t("setup.email")}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="username"
            testID="setup-email"
          />
          <TextField
            label={t("setup.password")}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            testID="setup-password"
          />
          <TextField
            label={t("setup.deviceLabel")}
            value={label}
            onChangeText={setLabel}
            testID="setup-label"
          />
          <BigButton
            label={t("setup.submit")}
            disabled={busy || email.trim() === "" || password === ""}
            onPress={() => void submit()}
            testID="setup-submit"
          />
        </>
      )}
    </Screen>
  );
}
