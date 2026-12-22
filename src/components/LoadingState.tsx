export function LoadingState({
  label = "Loading archival dataset…",
}: {
  label?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-24 px-4 text-center">
      <div
        className="relative h-12 w-12 rounded-full border animate-spin mb-4"
        style={{
          borderColor: "var(--border-hairline)",
          borderTopColor: "var(--accent-brass)",
          animationDuration: "1.4s",
        }}
      >
        <div
          className="absolute inset-2 rounded-full border"
          style={{ borderColor: "var(--border-subtle)" }}
        />
      </div>
      <p
        className="font-mono-code text-xs uppercase tracking-widest"
        style={{ color: "var(--ink-muted)" }}
      >
        {label}
      </p>
    </div>
  );
}
