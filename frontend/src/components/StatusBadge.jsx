import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";

const LIGHT_STYLES = {
  online: "border-[#BAE6FD] bg-[#F0F9FF] text-[#0C4A6E]",
  loading: "border-[#E2EDF5] bg-[#F8FAFC] text-[#64748B]",
  offline: "border-[#0C4A6E]/35 bg-white text-[#0C4A6E]",
};

const DARK_STYLES = {
  online: "border-[#0EA5E9]/45 bg-[#075985] text-[#BAE6FD]",
  loading: "border-white/15 bg-white/10 text-sky-100",
  offline: "border-white/25 bg-[#0C4A6E] text-sky-50",
};

const STATUS_META = {
  online: { label: "API Online", Icon: CheckCircle2, spin: false },
  loading: { label: "Checking API…", Icon: LoaderCircle, spin: true },
  offline: { label: "API Offline", Icon: AlertCircle, spin: false },
};

/**
 * Displays the live connectivity state of the FastAPI backend in cohesive blue tones.
 */
export function StatusBadge({ status = "loading", theme = "light", compact = false }) {
  const palette = theme === "dark" ? DARK_STYLES : LIGHT_STYLES;
  const meta = STATUS_META[status] || STATUS_META.offline;
  const { Icon } = meta;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border text-[11px] font-medium whitespace-nowrap ${
        compact ? "px-2 py-0.5" : "px-2.5 py-1"
      } ${palette[status] || palette.offline}`}
      role="status"
      aria-live="polite"
      title={`FastAPI Backend: ${meta.label}`}
    >
      <Icon
        className={`h-3 w-3 shrink-0 ${meta.spin ? "animate-spin" : ""}`}
        aria-hidden="true"
      />
      <span>{meta.label}</span>
    </span>
  );
}
