import { cn } from '../../utils/cn.js';

export function Input({ className, ...props }) {
  return (
    <input
      className={cn(
        'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none ring-brand-500 placeholder:text-slate-400 focus:ring-2',
        className
      )}
      {...props}
    />
  );
}
