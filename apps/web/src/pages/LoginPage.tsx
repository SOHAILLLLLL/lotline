import { type SubmitEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation } from "react-router";

import { useApi } from "@/api/ApiContext";
import { describeError } from "@/api/describeError";
import { ApiRequestError, call } from "@/api/request";
import { session } from "@/auth/session";
import { useSession } from "@/auth/useSession";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { TextField } from "@/components/Field";

function facilitiesFrom(details: Record<string, unknown>): { id: string; name: string }[] {
  const list = details.facilities;
  if (!Array.isArray(list)) return [];
  return list.flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) return [];
    const { id, name } = item as { id?: unknown; name?: unknown };
    return typeof id === "string" && typeof name === "string" ? [{ id, name }] : [];
  });
}

export function LoginPage() {
  const { t } = useTranslation();
  const api = useApi();
  const { user } = useSession();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [facilities, setFacilities] = useState<{ id: string; name: string }[]>([]);

  const from = (location.state as { from?: string } | null)?.from ?? "/facility";
  if (user !== null) return <Navigate to={from} replace />;

  async function signIn(facilityId?: string) {
    setBusy(true);
    setError(null);
    try {
      const tokens = await call(
        api.POST("/api/v1/auth/owner/login", {
          body: {
            email,
            password,
            ...(facilityId === undefined ? {} : { facility_id: facilityId }),
          },
        }),
      );
      session.start(tokens);
    } catch (e) {
      const choices =
        e instanceof ApiRequestError && e.code === "facility_required"
          ? facilitiesFrom(e.details)
          : [];
      if (choices.length > 0) {
        setFacilities(choices);
      } else if (e instanceof ApiRequestError && e.code === "facility_required") {
        setError(t("auth.noFacilityAccess"));
      } else if (e instanceof ApiRequestError && e.code === "invalid_credentials") {
        setError(t("auth.invalidCredentials"));
      } else {
        setError(describeError(e, t));
      }
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void signIn();
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <p className="text-2xl font-extrabold text-primary">{t("app.name")}</p>
      <h1 className="mt-2 text-3xl font-bold">{t("auth.loginTitle")}</h1>
      <div className="mt-6 grid gap-4">
        {error !== null && <Alert>{error}</Alert>}
        {facilities.length > 0 ? (
          <>
            <h2 className="text-lg font-semibold">{t("auth.chooseFacility")}</h2>
            {facilities.map((f) => (
              <Button key={f.id} disabled={busy} onClick={() => void signIn(f.id)}>
                {f.name}
              </Button>
            ))}
          </>
        ) : (
          <form onSubmit={onSubmit} className="grid gap-4" noValidate>
            <TextField
              label={t("auth.email")}
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
              }}
            />
            <TextField
              label={t("auth.password")}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
              }}
            />
            <Button type="submit" disabled={busy || email === "" || password === ""}>
              {t("auth.signIn")}
            </Button>
          </form>
        )}
        <p>
          {t("auth.noAccount")}{" "}
          <Link to="/signup" className="font-semibold text-primary underline">
            {t("auth.createAccount")}
          </Link>
        </p>
      </div>
    </main>
  );
}
