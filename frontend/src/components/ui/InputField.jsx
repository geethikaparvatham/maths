/**
 * Reusable labeled input field matching the workspace form system.
 */
export function InputField({
  id,
  label,
  hint,
  error,
  as = "input",
  className = "",
  inputClassName = "",
  ...props
}) {
  const FieldTag = as;

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-medium text-slate-700"
        >
          {label}
        </label>
      )}
      <FieldTag
        id={id}
        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#0C4A6E] placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
          error
            ? "border-[#0C4A6E] focus:border-[#0C4A6E] focus:ring-[#0C4A6E]/20"
            : "border-slate-300 focus:border-[#0284C7] focus:ring-[#0284C7]/20"
        } ${inputClassName}`}
        {...props}
      />
      {error ? (
        <p className="mt-1 text-xs font-medium text-[#0C4A6E]">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
