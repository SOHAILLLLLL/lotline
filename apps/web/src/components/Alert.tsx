type Tone = "error" | "success" | "info";

const styles: Record<Tone, { box: string; icon: string }> = {
  error: { box: "bg-danger text-white", icon: "⚠" },
  success: { box: "bg-success text-white", icon: "✓" },
  info: { box: "bg-warning text-ink", icon: "ℹ" },
};

/** Message with icon + colour + text (never colour alone). Errors interrupt screen readers. */
export function Alert({ tone = "error", children }: { tone?: Tone; children: string }) {
  const { box, icon } = styles[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex gap-2 rounded-md p-3 font-semibold ${box}`}
    >
      <span aria-hidden="true">{icon}</span>
      <span>{children}</span>
    </div>
  );
}
