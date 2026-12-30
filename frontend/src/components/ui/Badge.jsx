const TONE_CLASSES = {
  navy: "bg-[#101B35] text-white border-[#101B35]",
  blue: "bg-[#EEF3FF] text-[#2449C5] border-[#C7D6F7]",
  primary: "bg-[#EEF3FF] text-[#101B35] border-[#C7D6F7]",
  solidBlue: "bg-[#2449C5] text-white border-[#2449C5]",
  outline: "bg-white text-[#101B35] border-[#93B0F0]",
  slate: "bg-slate-100 text-[#475569] border-[#E5E7EB]",
  dark: "bg-[#101B35] text-blue-50 border-[#1E335C]",
};

/**
 * Compact monochromatic-blue semantic badge matching the EquationLab palette.
 */
export function Badge({ tone = "slate", className = "", children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap tabular-nums ${TONE_CLASSES[tone] || TONE_CLASSES.primary} ${className}`}
    >
      {children}
    </span>
  );
}
