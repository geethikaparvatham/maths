/**
 * Accessible horizontal tab bar supporting underline and pill variants
 * with crisp transition styling.
 */
export function Tabs({
  tabs,
  activeTab,
  onChange,
  variant = "underline",
  ariaLabel = "Section tabs",
  className = "",
}) {
  if (variant === "pills") {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200/90 bg-slate-100/90 p-1 ${className}`}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2449C5]/35 ${
                isActive
                  ? "bg-white text-[#101B35] ring-1 ring-inset ring-[#C7D6F7] shadow-[0_1px_2px_rgba(23,59,112,0.08)]"
                  : "text-slate-600 hover:bg-white/60 hover:text-[#101B35]"
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`ml-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                    isActive
                      ? "bg-[#EEF3FF] text-[#2449C5]"
                      : "bg-slate-200/70 text-slate-600"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex flex-wrap items-center gap-1 border-b border-slate-200 ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative -mb-px inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-[13px] font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2449C5]/30 ${
              isActive
                ? "border-[#2449C5] text-[#101B35]"
                : "border-transparent text-slate-600 hover:border-[#C7D6F7] hover:text-[#101B35]"
            }`}
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
            <span>{tab.label}</span>
            {tab.badge && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                  isActive
                    ? "bg-[#EEF3FF] text-[#2449C5]"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
