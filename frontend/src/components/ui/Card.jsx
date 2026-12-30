const PADDING_CLASSES = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

/**
 * Clean white card with subtle grey border, 12px radius, and soft elevation.
 */
export function Card({
  title,
  subtitle,
  action,
  padding = "md",
  className = "",
  headerClassName = "",
  children,
}) {
  const hasHeader = title || subtitle || action;

  return (
    <section
      className={`rounded-xl border border-[#E2EDF5] bg-white shadow-[0_1px_3px_rgba(12,74,110,0.04),0_4px_12px_rgba(12,74,110,0.025)] ${className}`}
    >
      {hasHeader && (
        <header
          className={`flex flex-wrap items-start justify-between gap-3 rounded-t-xl border-b border-[#E2EDF5]/80 bg-[#F8FAFC]/70 px-5 py-3.5 ${headerClassName}`}
        >
          <div className="min-w-0">
            {title && (
              <h3 className="text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-[#0C4A6E]">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs leading-relaxed text-[#64748B]">
                {subtitle}
              </p>
            )}
          </div>
          {action && (
            <div className="flex shrink-0 items-center gap-2">{action}</div>
          )}
        </header>
      )}
      <div className={PADDING_CLASSES[padding] ?? PADDING_CLASSES.md}>
        {children}
      </div>
    </section>
  );
}
