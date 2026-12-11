export function FormField({ label, error, children, hint }) {
  return (
    <label className="block">
      {label && <div className="mb-1.5 text-sm font-medium text-slate-700">{label}</div>}
      {children}
      {hint && !error && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
      {error && <div className="mt-1 text-xs text-red-600">{error}</div>}
    </label>
  );
}
