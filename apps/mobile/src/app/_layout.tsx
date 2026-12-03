import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, AppState, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppText } from "@/components/AppText";
import { Banner } from "@/components/Banner";
import { BigButton } from "@/components/BigButton";
import { useDatabase } from "@/db";
import { initI18n } from "@/i18n";
import { useSession } from "@/session";
import { colors, space } from "@/theme/tokens";

initI18n();

/** Opens the device DB (running migrations) and restores the session before any screen. */
function Boot() {
  const { t } = useTranslation();
  const db = useDatabase();
  const status = useSession((s) => s.status);
  const boot = useSession((s) => s.boot);
  const renewAccess = useSession((s) => s.renewAccess);
  const [bootFailed, setBootFailed] = useState(false);

  const start = useCallback(() => {
    boot().catch((error: unknown) => {
      console.warn("boot failed", error);
      setBootFailed(true);
    });
  }, [boot]);

  useEffect(() => {
    if (db.ready) start();
  }, [db.ready, start]);

  // Renew the access token whenever the worker comes back to the app (signal may be back).
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void renewAccess().catch(() => undefined);
    });
    return () => {
      subscription.remove();
    };
  }, [renewAccess]);

  if (bootFailed) {
    return (
      <View style={styles.center}>
        <Banner message={t("common.startupFailed")} />
        <BigButton
          label={t("common.retry")}
          testID="boot-retry"
          onPress={() => {
            setBootFailed(false);
            start();
          }}
        />
      </View>
    );
  }

  if (db.error !== null) {
    return (
      <View style={styles.center}>
        <Banner message={t("common.databaseError")} />
      </View>
    );
  }
  if (!db.ready || status === "booting") {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <AppText>{t("common.loading")}</AppText>
      </View>
    );
  }
  return <Stack screenOptions={{ headerShown: false, animation: "none" }} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Boot />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: space.md,
    padding: space.lg,
    backgroundColor: colors.background,
  },
});
