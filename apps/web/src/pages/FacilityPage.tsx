import { fieldErrors } from "@lotline/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type SubmitEvent, useState } from "react";
import { useTranslation } from "react-i18next";

import { useApi } from "@/api/ApiContext";
import { describeError } from "@/api/describeError";
import { ApiRequestError, call } from "@/api/request";
import { useSession } from "@/auth/useSession";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { PageHeader } from "@/components/PageHeader";

import { emptyFacility, FacilityFields, type FacilityValues } from "./FacilityFields";

export function FacilityPage() {
  const { t } = useTranslation();
  const api = useApi();
  const { user } = useSession();
  const query = useQuery({
    queryKey: ["facility"],
    queryFn: () => call(api.GET("/api/v1/facility")),
  });

  return (
    <>
      <PageHeader title={t("facility.title")} intro={t("facility.intro")} />
      {query.isPending && <p>{t("common.loading")}</p>}
      {query.isError && <Alert>{describeError(query.error, t)}</Alert>}
      {query.data !== undefined && (
        <FacilityForm
          key={query.data.id}
          initial={{
            ...emptyFacility,
            ...query.data,
            fda_contact_email: query.data.fda_contact_email ?? "",
          }}
          code={query.data.code}
          plan={query.data.plan}
          canEdit={user?.role === "owner"}
        />
      )}
    </>
  );
}

function FacilityForm({
  initial,
  code,
  plan,
  canEdit,
}: {
  initial: FacilityValues;
  code: string;
  plan: string;
  canEdit: boolean;
}) {
  const { t } = useTranslation();
  const api = useApi();
  const queryClient = useQueryClient();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const save = useMutation({
    mutationFn: ({ code: _code, ...body }: FacilityValues) =>
      call(api.PATCH("/api/v1/facility", { body })),
    onSuccess: (data) => {
      setErrors({});
      queryClient.setQueryData(["facility"], data);
    },
    onError: (e) => {
      setErrors(
        e instanceof ApiRequestError && e.code === "validation_error" ? fieldErrors(e.details) : {},
      );
    },
  });

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(values);
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-3xl gap-6" noValidate>
      {!canEdit && <Alert tone="info">{t("facility.readOnly")}</Alert>}
      {save.isError && <Alert>{errors.non_field_errors ?? describeError(save.error, t)}</Alert>}
      {save.isSuccess && <Alert tone="success">{t("common.saved")}</Alert>}
      <dl className="grid grid-cols-2 gap-4 rounded-md bg-surface p-4 sm:max-w-md">
        <div>
          <dt className="text-sm text-muted">{t("facility.code")}</dt>
          <dd className="text-lg font-bold">{code}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">{t("facility.plan")}</dt>
          <dd className="text-lg font-bold capitalize">{plan}</dd>
        </div>
      </dl>
      <FacilityFields
        values={values}
        onChange={setValues}
        errors={errors}
        showCode={false}
        disabled={!canEdit}
      />
      {canEdit && (
        <div>
          <Button type="submit" disabled={save.isPending}>
            {t("common.save")}
          </Button>
        </div>
      )}
    </form>
  );
}
