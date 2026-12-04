import { fieldErrors } from "@lotline/contracts";
import { type SubmitEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router";

import { useApi } from "@/api/ApiContext";
import { describeError } from "@/api/describeError";
import { ApiRequestError, call } from "@/api/request";
import { session } from "@/auth/session";
import { useSession } from "@/auth/useSession";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { TextField } from "@/components/Field";

import { emptyFacility, FacilityFields, type FacilityValues } from "./FacilityFields";

/** FR-ADM-01: owner account + company + first facility in one step. */
export function SignupPage() {
  const { t } = useTranslation();
  const api = useApi();
  const { user } = useSession();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organization, setOrganization] = useState("");
  const [facility, setFacility] = useState<FacilityValues>(emptyFacility);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user !== null) return <Navigate to="/facility" replace />;

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      const { fda_contact_email, ...required } = facility;
      const tokens = await call(
        api.POST("/api/v1/auth/owner/signup", {
          body: {
            full_name: fullName,
            email,
            password,
            organization_name: organization,
            facility: { ...required, ...(fda_contact_email === "" ? {} : { fda_contact_email }) },
          },
        }),
      );
      session.start(tokens);
    } catch (e) {
      if (e instanceof ApiRequestError && e.code === "email_in_use") {
        setErrors({ email: t("auth.emailInUse") });
      } else if (e instanceof ApiRequestError && e.code === "validation_error") {
        const found = fieldErrors(e.details);
        setErrors(found);
        setFormError(found.non_field_errors ?? t("common.fixFields"));
      } else {
        setFormError(describeError(e, t));
      }
    } finally {
      setBusy(false);
    }
  }

  const facilityErrors = Object.fromEntries(
    Object.entries(errors)
      .filter(([key]) => key.startsWith("facility."))
      .map(([key, value]) => [key.slice("facility.".length), value]),
  );

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-2xl font-extrabold text-primary">{t("app.name")}</p>
      <h1 className="mt-2 text-3xl font-bold">{t("auth.signupTitle")}</h1>
      <p className="mt-2 text-muted">{t("auth.signupIntro")}</p>
      <form onSubmit={(e) => void onSubmit(e)} className="mt-6 grid gap-8" noValidate>
        {formError !== null && <Alert>{formError}</Alert>}
        <section className="grid gap-4 sm:grid-cols-2">
          <h2 className="sm:col-span-2 text-xl font-bold">{t("auth.yourDetails")}</h2>
          <TextField
            label={t("auth.fullName")}
            required
            autoComplete="name"
            value={fullName}
            error={errors.full_name}
            onChange={(e) => {
              setFullName(e.target.value);
            }}
          />
          <TextField
            label={t("auth.email")}
            type="email"
            required
            autoComplete="username"
            value={email}
            error={errors.email}
            onChange={(e) => {
              setEmail(e.target.value);
            }}
          />
          <TextField
            label={t("auth.password")}
            type="password"
            required
            autoComplete="new-password"
            hint={t("auth.passwordHint")}
            value={password}
            error={errors.password}
            onChange={(e) => {
              setPassword(e.target.value);
            }}
          />
          <TextField
            label={t("auth.organizationName")}
            required
            autoComplete="organization"
            value={organization}
            error={errors.organization_name}
            onChange={(e) => {
              setOrganization(e.target.value);
            }}
          />
        </section>
        <section className="grid gap-4">
          <h2 className="text-xl font-bold">{t("auth.facilitySection")}</h2>
          <p className="text-muted">{t("auth.facilityIntro")}</p>
          <FacilityFields
            values={facility}
            onChange={setFacility}
            errors={facilityErrors}
            showCode
          />
        </section>
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={busy}>
            {t("auth.submitSignup")}
          </Button>
          <p>
            {t("auth.haveAccount")}{" "}
            <Link to="/login" className="font-semibold text-primary underline">
              {t("auth.signIn")}
            </Link>
          </p>
        </div>
      </form>
    </main>
  );
}
