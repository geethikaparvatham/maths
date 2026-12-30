import { RefreshCw, ServerOff, Terminal } from "lucide-react";
import { Button } from "./ui/Button.jsx";

/**
 * Shared actionable alert shown whenever the FastAPI backend cannot be reached.
 */
export function BackendOfflineBanner({ onRetry, isChecking = false }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#101B35]/35 bg-[#EEF3FF] px-4 py-3 text-xs text-[#101B35]"
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <ServerOff
          className="mt-0.5 h-4 w-4 shrink-0 text-[#101B35]"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="font-semibold text-[#101B35]">Backend API is currently unavailable</p>
          <p className="mt-0.5 text-slate-700">
            Calculations require the live FastAPI server (no simulated or hardcoded results are used).
            Start it from <code className="rounded bg-[#D6E0FA] px-1 py-0.5 font-mono text-[#101B35]">backend/</code>:
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-[#C7D6F7] bg-white px-2.5 py-1 font-mono text-[11px] text-[#101B35]">
            <Terminal className="h-3 w-3 shrink-0 text-[#2449C5]" aria-hidden="true" />
            uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
          </p>
        </div>
      </div>

      {onRetry && (
        <Button
          variant="secondary"
          size="sm"
          icon={RefreshCw}
          onClick={onRetry}
          disabled={isChecking}
          className={isChecking ? "[&>svg]:animate-spin shrink-0" : "shrink-0"}
        >
          {isChecking ? "Checking…" : "Retry Connection"}
        </Button>
      )}
    </div>
  );
}
