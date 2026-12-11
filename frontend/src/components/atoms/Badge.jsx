import { cn } from '../../utils/cn.js';

export function Badge({ children, className, color }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-slate-100 text-slate-700', className)} style={color ? { backgroundColor: `${color}20`, color } : undefined}>
      {children}
    </span>
  );
}
