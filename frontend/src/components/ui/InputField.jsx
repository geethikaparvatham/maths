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
        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#101B35] placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
          error
            ? "border-[#101B35] focus:border-[#101B35] focus:ring-[#101B35]/20"
            : "border-slate-300 focus:border-[#2449C5] focus:ring-[#2449C5]/20"
        } ${inputClassName}`}
        {...props}
      />
      {error ? (
        <p className="mt-1 text-xs font-medium text-[#101B35]">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
