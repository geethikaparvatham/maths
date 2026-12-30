import { AlertCircle, CheckCircle2, LoaderCircle } from "lucide-react";

const LIGHT_STYLES = {
  online: "border-[#C7D6F7] bg-[#EEF3FF] text-[#101B35]",
  loading: "border-[#E5E7EB] bg-[#F8FAFC] text-[#64748B]",
  offline: "border-[#101B35]/35 bg-white text-[#101B35]",
};

const DARK_STYLES = {
  online: "border-[#3565E8]/45 bg-[#1B3368] text-[#D6E0FA]",
  loading: "border-white/15 bg-white/10 text-blue-100",
  offline: "border-white/25 bg-[#101B35] text-blue-50",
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
