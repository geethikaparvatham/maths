const VARIANT_CLASSES = {
  primary:
    "bg-[#2449C5] text-white border border-[#2449C5] shadow-[0_1px_2px_rgba(16,29,56,0.16)] hover:bg-[#1E3DA8] hover:border-[#1E3DA8] focus-visible:ring-[#3565E8]/35",
  navy:
    "bg-[#101B35] text-white border border-[#101B35] shadow-[0_1px_2px_rgba(16,29,56,0.2)] hover:bg-[#1B2F57] hover:border-[#1B2F57] focus-visible:ring-[#3565E8]/35",
  secondary:
    "bg-white text-[#172033] border border-[#E5E7EB] shadow-[0_1px_2px_rgba(16,29,56,0.03)] hover:bg-[#F8FAFC] hover:border-[#C7D6F7] hover:text-[#2449C5] focus-visible:ring-[#3565E8]/25",
  subtle:
    "bg-[#EEF3FF] text-[#2449C5] border border-[#D6E0FA] hover:bg-[#E1EAFF] hover:border-[#B8CBF5] hover:text-[#101B35] focus-visible:ring-[#3565E8]/25",
  ghost:
    "bg-transparent text-[#64748B] border border-transparent hover:bg-[#EEF3FF] hover:text-[#2449C5] focus-visible:ring-[#3565E8]/25",
  danger:
    "bg-white text-[#101B35] border border-[#101B35]/35 hover:bg-[#EEF3FF] focus-visible:ring-[#101B35]/20",
};

const SIZE_CLASSES = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-[10px]",
  md: "h-9 px-3.5 text-[13px] gap-2 rounded-[10px]",
  lg: "h-10 px-4 text-[13px] gap-2 rounded-[10px]",
};

/**
 * Reusable action button aligned to the #101B35 / #2449C5 / #3565E8 design system.
 */
export function Button({
  type = "button",
  variant = "primary",
  size = "md",
  icon: Icon,
  iconRight: IconRight,
  className = "",
  disabled = false,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center font-medium whitespace-nowrap transition-all duration-150 active:scale-[0.985] motion-reduce:active:scale-100 focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
      {children}
      {IconRight && <IconRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
    </button>
  );
}
