import { type InputHTMLAttributes, type SelectHTMLAttributes, useId } from "react";

interface Common {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
}

function useFieldIds(hint?: string, error?: string) {
  const id = useId();
  const hintId = hint === undefined ? undefined : `${id}-hint`;
  const errorId = error === undefined ? undefined : `${id}-error`;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return { id, hintId, errorId, describedBy };
}

const inputClass =
  "mt-1 block w-full rounded-md border-2 px-3 py-2 min-h-11 text-base aria-invalid:border-danger";

function Label({
  id,
  label,
  required,
}: {
  id: string;
  label: string;
  required?: boolean | undefined;
}) {
  return (
    <label htmlFor={id} className="block font-semibold">
      {label}
      {required === true && (
        <span aria-hidden="true" className="text-danger">
          {" *"}
        </span>
      )}
    </label>
  );
}

function Messages({
  hint,
  hintId,
  error,
  errorId,
}: Common & { hintId?: string | undefined; errorId?: string | undefined }) {
  return (
    <>
      {hint !== undefined && (
        <p id={hintId} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
      {error !== undefined && (
        <p id={errorId} className="mt-1 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </>
  );
}

export function TextField({
  label,
  hint,
  error,
  ...input
}: Common & InputHTMLAttributes<HTMLInputElement>) {
  const ids = useFieldIds(hint, error);
  return (
    <div>
      <Label id={ids.id} label={label} required={input.required} />
      <input
        id={ids.id}
        aria-invalid={error !== undefined}
        aria-describedby={ids.describedBy}
        className={`${inputClass} border-line`}
        {...input}
      />
      <Messages hint={hint} hintId={ids.hintId} error={error} errorId={ids.errorId} label={label} />
    </div>
  );
}

export function SelectField({
  label,
  hint,
  error,
  options,
  ...select
}: Common &
  SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  const ids = useFieldIds(hint, error);
  return (
    <div>
      <Label id={ids.id} label={label} required={select.required} />
      <select
        id={ids.id}
        aria-invalid={error !== undefined}
        aria-describedby={ids.describedBy}
        className={`${inputClass} border-line bg-white`}
        {...select}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Messages hint={hint} hintId={ids.hintId} error={error} errorId={ids.errorId} label={label} />
    </div>
  );
}
