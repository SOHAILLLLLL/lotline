import { Redirect } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/AppText";
import { Banner } from "@/components/Banner";
import { BigButton } from "@/components/BigButton";
import { Screen } from "@/components/Screen";
import { useSession } from "@/session";
import { space } from "@/theme/tokens";

/**
 * Dock home: two huge actions (FR-RCV-01 / FR-SHP-01 entry points). Receiving and shipping are
 * built in M2/M3; until then the buttons are visibly disabled with the reason.
 */
export default function HomeScreen() {
  const { t } = useTranslation();
  const status = useSession((s) => s.status);
  const worker = useSession((s) => s.worker);
  const profile = useSession((s) => s.profile);
  const offline = useSession((s) => s.offline);
  const signOut = useSession((s) => s.signOut);

  if (status !== "signedIn" || worker === null || profile === null) return <Redirect href="/" />;

  return (
    <Screen>
      <View>
        <AppText variant="title" accessibilityRole="header">
          {t("home.greeting", { name: worker.fullName })}
        </AppText>
        <AppText color="textMuted">
          {t("home.facilityDevice", { facility: profile.facilityName, code: profile.shortCode })}
        </AppText>
      </View>
      {offline && <Banner tone="warning" message={t("home.offline")} />}
      <View style={styles.actions}>
        <BigButton
          large
          disabled
          label={t("home.receive")}
          hint={t("home.comingSoon")}
          onPress={() => undefined}
        />
        <BigButton
          large
          disabled
          label={t("home.ship")}
          hint={t("home.comingSoon")}
          onPress={() => undefined}
        />
      </View>
      <BigButton
        tone="secondary"
        label={t("home.switchWorker")}
        testID="switch-worker"
        onPress={() => void signOut()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ actions: { flex: 1, gap: space.md, justifyContent: "center" } });
