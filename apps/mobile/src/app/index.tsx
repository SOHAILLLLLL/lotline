import { Redirect } from "expo-router";

import { useSession } from "@/session";

/** Routes to the right screen for the session state. */
export default function Index() {
  const status = useSession((s) => s.status);
  if (status === "needsSetup") return <Redirect href="/setup" />;
  if (status === "signedIn") return <Redirect href="/home" />;
  return <Redirect href="/login" />;
}
