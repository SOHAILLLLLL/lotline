import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router";

import { useApi } from "@/api/ApiContext";
import { session } from "@/auth/session";
import { useSession } from "@/auth/useSession";
import { Button } from "@/components/Button";

/** Signed-in shell: navigation + page. Sends signed-out visitors to /login. */
export function Layout() {
  const { t } = useTranslation();
  const { user, ready } = useSession();
  const api = useApi();
  const location = useLocation();
  // Set on purpose-made sign-out, so the next person starts on the default page.
  const [signedOutHere, setSignedOutHere] = useState(false);

  if (!ready) return <p className="p-8">{t("common.loading")}</p>;
  if (user === null) {
    // "Return to where you were" is only for visitors bounced here (e.g. an expired session),
    // not for the next person to use this computer after a sign-out.
    const state = signedOutHere ? undefined : { from: location.pathname };
    return <Navigate to="/login" replace state={state} />;
  }

  async function signOut() {
    const refresh = session.getRefreshToken();
    if (refresh !== null) {
      await api.POST("/api/v1/auth/logout", { body: { refresh } }).catch(() => undefined);
    }
    setSignedOutHere(true);
    session.clear(); // Providers clears the query cache whenever the session ends
  }

  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 font-semibold ${isActive ? "bg-white text-primary" : "text-white hover:bg-primary-dark"}`;

  return (
    <div className="min-h-screen">
      <header className="bg-primary text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
          <span className="text-xl font-extrabold">{t("app.name")}</span>
          <nav aria-label={t("nav.label")} className="flex gap-1">
            <NavLink to="/facility" className={link}>
              {t("nav.facility")}
            </NavLink>
            <NavLink to="/team" className={link}>
              {t("nav.team")}
            </NavLink>
            <NavLink to="/devices" className={link}>
              {t("nav.devices")}
            </NavLink>
          </nav>
          <span className="ml-auto text-sm">
            {t("nav.signedInAs", { name: user.fullName, role: t(`roles.${user.role}`) })}
          </span>
          <Button tone="secondary" small onClick={() => void signOut()}>
            {t("nav.signOut")}
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
