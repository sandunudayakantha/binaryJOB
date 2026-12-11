import { cn } from '../../utils/cn.js';

export function Badge({ children, className, color }) {
  const style = color
    ? { backgroundColor: `${color}20`, color, borderColor: `${color}40` }
    : undefined;

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium border',
        !color && 'bg-white/[0.35] text-slate-700 border-slate-300/60',
        className
      )}
      style={style}
    >
      {children}
    </span>
  );
}
