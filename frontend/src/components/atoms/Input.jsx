import { cn } from '../../utils/cn.js';

const variants = {
  default: 'border-white/[0.55] bg-white/25 text-slate-900 placeholder:text-slate-400 ring-brand-500/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]',
  glass: 'border-white/30 bg-white/15 text-white placeholder:text-slate-300/80 ring-white/40 backdrop-blur-md',
};

export function Input({ className, variant = 'default', ...props }) {
  return (
    <input
      className={cn(
        'w-full rounded-full border px-5 py-3.5 text-sm outline-none focus:ring-2 transition',
        variants[variant] || variants.default,
        className
      )}
      {...props}
    />
  );
}
