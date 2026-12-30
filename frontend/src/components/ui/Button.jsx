const VARIANT_CLASSES = {
  primary:
    "bg-[#0284C7] text-white border border-[#0284C7] shadow-[0_1px_2px_rgba(12,74,110,0.16)] hover:bg-[#0369A1] hover:border-[#0369A1] focus-visible:ring-[#0EA5E9]/35",
  navy:
    "bg-[#0C4A6E] text-white border border-[#0C4A6E] shadow-[0_1px_2px_rgba(12,74,110,0.2)] hover:bg-[#164E63] hover:border-[#164E63] focus-visible:ring-[#0EA5E9]/35",
  secondary:
    "bg-white text-[#0C4A6E] border border-[#E2EDF5] shadow-[0_1px_2px_rgba(12,74,110,0.03)] hover:bg-[#F8FAFC] hover:border-[#BAE6FD] hover:text-[#0284C7] focus-visible:ring-[#0EA5E9]/25",
  subtle:
    "bg-[#F0F9FF] text-[#0284C7] border border-[#BAE6FD] hover:bg-[#E0F2FE] hover:border-[#7DD3FC] hover:text-[#0C4A6E] focus-visible:ring-[#0EA5E9]/25",
  ghost:
    "bg-transparent text-[#64748B] border border-transparent hover:bg-[#F0F9FF] hover:text-[#0284C7] focus-visible:ring-[#0EA5E9]/25",
  danger:
    "bg-white text-[#0C4A6E] border border-[#0C4A6E]/35 hover:bg-[#F0F9FF] focus-visible:ring-[#0C4A6E]/20",
};

const SIZE_CLASSES = {
  sm: "h-8 px-3 text-xs gap-1.5 rounded-[10px]",
  md: "h-9 px-3.5 text-[13px] gap-2 rounded-[10px]",
  lg: "h-10 px-4 text-[13px] gap-2 rounded-[10px]",
};

/**
 * Reusable action button aligned to the #0C4A6E / #0284C7 / #0EA5E9 design system.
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
