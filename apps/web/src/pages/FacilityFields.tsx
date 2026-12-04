import { useTranslation } from "react-i18next";

import { SelectField, TextField } from "@/components/Field";

export interface FacilityValues {
  code: string;
  legal_name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postal_code: string;
  timezone: string;
  fda_contact_name: string;
  fda_contact_phone: string;
  fda_contact_email: string;
}

export const emptyFacility: FacilityValues = {
  code: "",
  legal_name: "",
  phone: "",
  street: "",
  city: "",
  state: "",
  postal_code: "",
  timezone: "America/Chicago",
  fda_contact_name: "",
  fda_contact_phone: "",
  fda_contact_email: "",
};

/** US time zones (MVP market). Values are IANA names, validated again by the API. */
const TIME_ZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Phoenix",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
  "America/Puerto_Rico",
] as const;

interface Props {
  values: FacilityValues;
  onChange: (values: FacilityValues) => void;
  /** Field errors keyed by API field name. */
  errors: Record<string, string>;
  /** The code is fixed after creation, so it is shown only on sign-up. */
  showCode: boolean;
  disabled?: boolean;
}

/** The FSMA 204 "location description" fields plus the FDA contact (FR-ADM-01). */
export function FacilityFields({ values, onChange, errors, showCode, disabled }: Props) {
  const { t } = useTranslation();
  const field = (name: keyof FacilityValues) => ({
    name,
    value: values[name],
    error: errors[name],
    disabled,
    onChange: (event: { target: { value: string } }) => {
      onChange({ ...values, [name]: event.target.value });
    },
  });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {showCode && (
        <TextField
          label={t("facility.code")}
          hint={t("facility.codeHint")}
          required
          maxLength={6}
          autoCapitalize="characters"
          {...field("code")}
        />
      )}
      <div className={showCode ? "" : "sm:col-span-2"}>
        <TextField
          label={t("facility.legalName")}
          required
          autoComplete="organization"
          {...field("legal_name")}
        />
      </div>
      <TextField
        label={t("facility.phone")}
        required
        type="tel"
        autoComplete="tel"
        {...field("phone")}
      />
      <SelectField
        label={t("facility.timezone")}
        required
        options={TIME_ZONES.map((value) => ({ value, label: t(`facility.timezones.${value}`) }))}
        {...field("timezone")}
      />
      <div className="sm:col-span-2">
        <TextField
          label={t("facility.street")}
          required
          autoComplete="street-address"
          {...field("street")}
        />
      </div>
      <TextField
        label={t("facility.city")}
        required
        autoComplete="address-level2"
        {...field("city")}
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField
          label={t("facility.state")}
          hint={t("facility.stateHint")}
          required
          maxLength={2}
          autoComplete="address-level1"
          {...field("state")}
        />
        <TextField
          label={t("facility.postalCode")}
          required
          autoComplete="postal-code"
          {...field("postal_code")}
        />
      </div>
      <fieldset className="sm:col-span-2 grid gap-4 sm:grid-cols-2 rounded-md border-2 border-surface p-4">
        <legend className="px-1 font-bold">{t("facility.contactSection")}</legend>
        <p className="sm:col-span-2 text-sm text-muted">{t("facility.contactIntro")}</p>
        <TextField label={t("facility.contactName")} required {...field("fda_contact_name")} />
        <TextField
          label={t("facility.contactPhone")}
          required
          type="tel"
          {...field("fda_contact_phone")}
        />
        <div className="sm:col-span-2">
          <TextField
            label={`${t("facility.contactEmail")} (${t("common.optional")})`}
            type="email"
            {...field("fda_contact_email")}
          />
        </div>
      </fieldset>
    </div>
  );
}
