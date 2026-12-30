const TONE_CLASSES = {
  navy: "bg-[#0C4A6E] text-white border-[#0C4A6E]",
  blue: "bg-[#F0F9FF] text-[#0284C7] border-[#BAE6FD]",
  primary: "bg-[#F0F9FF] text-[#0C4A6E] border-[#BAE6FD]",
  solidBlue: "bg-[#0284C7] text-white border-[#0284C7]",
  outline: "bg-white text-[#0C4A6E] border-[#38BDF8]",
  slate: "bg-slate-100 text-[#475569] border-[#E2EDF5]",
  dark: "bg-[#0C4A6E] text-sky-50 border-[#164E63]",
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
