import { cn } from '../../utils/cn.js';
export function Textarea({ className, ...props }) {
  return <textarea className={cn('w-full rounded-3xl border border-white/[0.55] bg-white/25 px-4 py-3 text-sm outline-none ring-brand-500/25 focus:ring-2 backdrop-blur-sm transition shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]', className)} {...props} />;
}
