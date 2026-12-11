export function Spinner({ className = 'h-5 w-5' }) {
  return <div className={`animate-spin rounded-full border-2 border-slate-200 border-t-brand-600 ${className}`} />;
}
