import { cn } from '../../utils/cn.js';

const variants = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm border border-transparent',
  secondary: 'bg-white/80 text-slate-700 border border-slate-300/80 hover:bg-white backdrop-blur-sm',
  danger: 'bg-red-600 text-white hover:bg-red-700 border border-transparent',
  ghost: 'bg-transparent text-slate-700 hover:bg-slate-100/80 border border-transparent',
  glass: 'bg-white/20 text-white border border-white/30 hover:bg-white/30 shadow-[0_10px_30px_rgba(0,0,0,0.2)] backdrop-blur-md',
};

export function Button({ className, variant = 'primary', type = 'button', disabled, children, ...props }) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-medium transition duration-200 disabled:opacity-60 disabled:cursor-not-allowed',
        variants[variant] || variants.primary,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
