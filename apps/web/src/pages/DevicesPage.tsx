import { type Schemas } from "@lotline/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useApi } from "@/api/ApiContext";
import { describeError } from "@/api/describeError";
import { call } from "@/api/request";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";
import { PageHeader } from "@/components/PageHeader";

type Device = Schemas["Device"];

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

/** FR-ADM-03: see the facility's phones and disconnect lost or replaced ones. */
export function DevicesPage() {
  const { t } = useTranslation();
  const api = useApi();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState<Device | null>(null);

  const devices = useQuery({
    queryKey: ["devices"],
    queryFn: () => call(api.GET("/api/v1/devices")),
  });
  const revoke = useMutation({
    mutationFn: (id: string) =>
      call(api.POST("/api/v1/devices/{device_id}/revoke", { params: { path: { device_id: id } } })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["devices"] }),
  });

  return (
    <>
      <PageHeader title={t("devices.title")} intro={t("devices.intro")} />
      {devices.isError && <Alert>{describeError(devices.error, t)}</Alert>}
      {revoke.isError && <Alert>{describeError(revoke.error, t)}</Alert>}
      {devices.isPending && <p>{t("common.loading")}</p>}
      {devices.data?.length === 0 && <p>{t("devices.empty")}</p>}
      {devices.data !== undefined && devices.data.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-line">
                <th scope="col" className="py-2 pr-4">
                  {t("devices.label")}
                </th>
                <th scope="col" className="py-2 pr-4">
                  {t("devices.code")}
                </th>
                <th scope="col" className="py-2 pr-4">
                  {t("devices.platform")}
                </th>
                <th scope="col" className="py-2 pr-4">
                  {t("devices.lastSeen")}
                </th>
                <th scope="col" className="py-2 pr-4">
                  {t("devices.status")}
                </th>
                <th scope="col" className="py-2">
                  <span className="sr-only">{t("team.actions")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {devices.data.map((d) => (
                <tr key={d.id} className="border-b border-surface">
                  <td className="py-3 pr-4 font-semibold">{d.label}</td>
                  <td className="py-3 pr-4 font-mono">{d.short_code}</td>
                  <td className="py-3 pr-4 capitalize">{d.platform}</td>
                  <td className="py-3 pr-4">
                    {d.last_seen_at == null
                      ? t("devices.never")
                      : dateFormat.format(new Date(d.last_seen_at))}
                  </td>
                  <td className="py-3 pr-4">
                    {d.revoked_at == null ? t("devices.active") : t("devices.revoked")}
                  </td>
                  <td className="py-3">
                    {d.revoked_at == null && (
                      <Button
                        tone="secondary"
                        small
                        onClick={() => {
                          setConfirming(d);
                        }}
                      >
                        {t("devices.revoke")}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {confirming !== null && (
        <Dialog
          title={t("devices.revoke")}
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
                  revoke.mutate(confirming.id);
                  setConfirming(null);
                }}
              >
                {t("devices.revoke")}
              </Button>
            </>
          }
        >
          <p>{t("devices.confirmRevoke", { label: confirming.label })}</p>
        </Dialog>
      )}
    </>
  );
}
