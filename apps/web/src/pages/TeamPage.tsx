import { fieldErrors, type Schemas } from "@lotline/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type SubmitEvent, useState } from "react";
import { useTranslation } from "react-i18next";

import { useApi } from "@/api/ApiContext";
import { describeError } from "@/api/describeError";
import { ApiRequestError, call } from "@/api/request";
import { useSession } from "@/auth/useSession";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { TextField } from "@/components/Field";
import { PageHeader } from "@/components/PageHeader";

type Member = Schemas["Member"];

/** FR-ADM-03/04: add dock workers and managers, deactivate, reset PINs. */
export function TeamPage() {
  const { t } = useTranslation();
  const api = useApi();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const [pinShown, setPinShown] = useState<{ name: string; pin: string } | null>(null);
  const [confirming, setConfirming] = useState<{
    member: Member;
    action: "deactivate" | "resetPin";
  } | null>(null);

  const members = useQuery({
    queryKey: ["members"],
    queryFn: () => call(api.GET("/api/v1/users")),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["members"] });

  const setActive = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      call(
        api.PATCH("/api/v1/users/{user_id}", {
          params: { path: { user_id: id } },
          body: { is_active: active },
        }),
      ),
    onMutate: () => {
      resetPin.reset(); // show only the latest action's error
    },
    onSettled: refresh,
  });
  const resetPin = useMutation({
    mutationFn: (member: Member) =>
      call(
        api.POST("/api/v1/users/{user_id}/reset-pin", {
          params: { path: { user_id: member.id } },
          body: {},
        }),
      ),
    onMutate: () => {
      setActive.reset();
    },
    onSuccess: (result, member) => {
      if (result.initial_pin != null)
        setPinShown({ name: member.full_name, pin: result.initial_pin });
    },
  });

  const canManage = (m: Member) =>
    m.id !== user?.userId &&
    m.role !== "owner" &&
    (m.role === "dock_worker" || user?.role === "owner");
  const actionError: Error | null = setActive.isError ? setActive.error : resetPin.error;

  return (
    <>
      <PageHeader title={t("team.title")} intro={t("team.intro")} />
      {members.isError && <Alert>{describeError(members.error, t)}</Alert>}
      {actionError !== null && <Alert>{describeError(actionError, t)}</Alert>}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-line">
              <th scope="col" className="py-2 pr-4">
                {t("team.name")}
              </th>
              <th scope="col" className="py-2 pr-4">
                {t("team.contact")}
              </th>
              <th scope="col" className="py-2 pr-4">
                {t("team.role")}
              </th>
              <th scope="col" className="py-2 pr-4">
                {t("team.status")}
              </th>
              <th scope="col" className="py-2">
                {t("team.actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {members.isPending && (
              <tr>
                <td colSpan={5} className="py-3">
                  {t("common.loading")}
                </td>
              </tr>
            )}
            {members.data?.length === 0 && (
              <tr>
                <td colSpan={5} className="py-3">
                  {t("team.empty")}
                </td>
              </tr>
            )}
            {members.data?.map((m) => (
              <tr key={m.id} className="border-b border-surface">
                <td className="py-3 pr-4 font-semibold">
                  {m.full_name}
                  {m.id === user?.userId && <span className="text-muted"> ({t("team.you")})</span>}
                </td>
                <td className="py-3 pr-4">{m.phone ?? m.email ?? ""}</td>
                <td className="py-3 pr-4">{t(`roles.${m.role}`)}</td>
                <td className="py-3 pr-4">{m.is_active ? t("team.active") : t("team.inactive")}</td>
                <td className="flex flex-wrap gap-2 py-3">
                  {canManage(m) && m.is_active && (
                    <Button
                      tone="secondary"
                      small
                      onClick={() => {
                        setConfirming({ member: m, action: "deactivate" });
                      }}
                    >
                      {t("team.deactivate")}
                    </Button>
                  )}
                  {canManage(m) && !m.is_active && (
                    <Button
                      tone="secondary"
                      small
                      onClick={() => {
                        setActive.mutate({ id: m.id, active: true });
                      }}
                    >
                      {t("team.reactivate")}
                    </Button>
                  )}
                  {canManage(m) && m.role === "dock_worker" && m.is_active && (
                    <Button
                      tone="secondary"
                      small
                      disabled={resetPin.isPending}
                      onClick={() => {
                        setConfirming({ member: m, action: "resetPin" });
                      }}
                    >
                      {t("team.resetPin")}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <AddMemberForm
          role="dock_worker"
          onCreated={(name, pin) => {
            void refresh();
            if (pin !== null) setPinShown({ name, pin });
          }}
        />
        {user?.role === "owner" && (
          <AddMemberForm role="manager" onCreated={() => void refresh()} />
        )}
      </div>

      {confirming !== null && (
        <Dialog
          title={confirming.action === "deactivate" ? t("team.deactivate") : t("team.resetPin")}
          onClose={() => {
            setConfirming(null);
          }}
          actions={
            <>
              <Button
                tone="secondary"
                onClick={() => {
                  setConfirming(null);
                }}
              >
                {t("common.cancel")}
              </Button>
              <Button
                tone="danger"
                onClick={() => {
                  if (confirming.action === "deactivate") {
                    setActive.mutate({ id: confirming.member.id, active: false });
                  } else {
                    resetPin.mutate(confirming.member);
                  }
                  setConfirming(null);
                }}
              >
                {confirming.action === "deactivate" ? t("team.deactivate") : t("team.resetPin")}
              </Button>
            </>
          }
        >
          <p>
            {confirming.action === "deactivate"
              ? t("team.confirmDeactivate", { name: confirming.member.full_name })
              : t("team.confirmResetPin", { name: confirming.member.full_name })}
          </p>
        </Dialog>
      )}

      {pinShown !== null && (
        <Dialog
          title={t("team.pinTitle", { name: pinShown.name })}
          onClose={() => {
            setPinShown(null);
          }}
          actions={
            <Button
              onClick={() => {
                setPinShown(null);
              }}
            >
              {t("common.close")}
            </Button>
          }
        >
          <p
            className="text-center text-5xl font-extrabold tracking-[0.3em]"
            data-testid="shown-pin"
          >
            {pinShown.pin}
          </p>
          <p className="mt-4">{t("team.pinGive", { name: pinShown.name })}</p>
        </Dialog>
      )}
    </>
  );
}

function AddMemberForm({
  role,
  onCreated,
}: {
  role: "dock_worker" | "manager";
  onCreated: (name: string, initialPin: string | null) => void;
}) {
  const { t } = useTranslation();
  const api = useApi();
  const empty = { full_name: "", phone: "", pin: "", email: "", password: "" };
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const create = useMutation({
    mutationFn: () => {
      const body =
        role === "dock_worker"
          ? {
              role,
              full_name: values.full_name,
              phone: values.phone,
              ...(values.pin === "" ? {} : { pin: values.pin }),
            }
          : { role, full_name: values.full_name, email: values.email, password: values.password };
      return call(api.POST("/api/v1/users", { body }));
    },
    onSuccess: (member) => {
      setErrors({});
      setValues(empty);
      onCreated(member.full_name, member.initial_pin ?? null);
    },
    onError: (e) => {
      if (e instanceof ApiRequestError && e.code === "validation_error")
        setErrors(fieldErrors(e.details));
      else if (e instanceof ApiRequestError && e.code === "phone_in_use")
        setErrors({ phone: t("team.phoneInUse") });
      else if (e instanceof ApiRequestError && e.code === "email_in_use")
        setErrors({ email: t("team.emailInUse") });
      else setErrors({});
    },
  });

  const field = (name: keyof typeof empty) => ({
    value: values[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => {
      setValues({ ...values, [name]: event.target.value });
    },
  });
  const title = role === "dock_worker" ? t("team.addWorker") : t("team.addManager");
  const shownFields =
    role === "dock_worker" ? ["full_name", "phone", "pin"] : ["full_name", "email", "password"];
  // A field error is "handled" only if it can appear next to a field on this form.
  const fieldErrorShown = Object.keys(errors).some((key) => shownFields.includes(key));
  const formError = !create.isError
    ? null
    : fieldErrorShown
      ? null
      : create.error instanceof ApiRequestError && create.error.code === "validation_error"
        ? (errors.non_field_errors ?? Object.values(errors)[0] ?? describeError(create.error, t))
        : describeError(create.error, t);

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    create.mutate();
  }

  return (
    <section aria-label={title}>
      <h2 className="text-xl font-bold">{title}</h2>
      {role === "manager" && <p className="mt-1 text-muted">{t("team.managerHint")}</p>}
      <form onSubmit={onSubmit} className="mt-4 grid gap-4" noValidate>
        {formError !== null && <Alert>{formError}</Alert>}
        <TextField label={t("team.name")} required {...field("full_name")} />
        {role === "dock_worker" ? (
          <>
            <TextField label={t("team.workerPhone")} type="tel" required {...field("phone")} />
            <TextField
              label={`${t("team.pin")} (${t("common.optional")})`}
              hint={t("team.pinHint")}
              inputMode="numeric"
              maxLength={6}
              autoComplete="off"
              {...field("pin")}
            />
          </>
        ) : (
          <>
            <TextField label={t("auth.email")} type="email" required {...field("email")} />
            <TextField
              label={t("auth.password")}
              type="password"
              required
              autoComplete="new-password"
              hint={t("auth.passwordHint")}
              {...field("password")}
            />
          </>
        )}
        <div>
          <Button type="submit" disabled={create.isPending}>
            {t("team.add")}
          </Button>
        </div>
      </form>
    </section>
  );
}
