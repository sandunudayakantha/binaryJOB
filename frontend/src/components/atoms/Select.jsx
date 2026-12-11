import { Children, isValidElement, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '../../utils/cn.js';

function normalizeOptions(children, options) {
  if (Array.isArray(options) && options.length) {
    return options.map((o) => ({ value: String(o.value ?? ''), label: o.label ?? String(o.value ?? ''), disabled: !!o.disabled }));
  }
  const out = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === 'option') {
      out.push({
        value: String(child.props.value ?? ''),
        label: typeof child.props.children === 'string' ? child.props.children : String(child.props.children ?? child.props.value ?? ''),
        disabled: !!child.props.disabled,
      });
    }
  });
  return out;
}

export function Select({ className, children, options, value, defaultValue, onChange, placeholder = 'Select...', disabled, name, multiple }) {
  // Fallback to native for multi-select (rare) to avoid breaking behavior.
  if (multiple) {
    return (
      <select
        multiple
        name={name}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        disabled={disabled}
        className={cn('w-full rounded-2xl border border-white/[0.55] bg-white/25 px-4 py-3 text-sm outline-none ring-brand-500/25 focus:ring-2', className)}
      >
        {children}
      </select>
    );
  }

  const opts = useMemo(() => normalizeOptions(children, options), [children, options]);
  const isControlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue ?? '');
  const currentValue = String(isControlled ? value : internal ?? '');
  const selected = opts.find((o) => o.value === currentValue);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0, ready: false });
  const rootRef = useRef(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (rootRef.current?.contains(e.target)) return;
      if (menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const updatePos = () => {
    const btn = btnRef.current;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const gap = 6;
    const menuH = menuRef.current?.offsetHeight || 0;
    let top = r.bottom + gap; // default: directly below dropdown
    if (menuH) {
      const spaceBelow = window.innerHeight - r.bottom - gap;
      const spaceAbove = r.top - gap;
      if (spaceBelow < menuH && spaceAbove > spaceBelow) {
        top = r.top - menuH - gap;
      }
    }
    setPos({
      top: Math.round(top),
      left: Math.round(Math.max(8, Math.min(r.left, window.innerWidth - r.width - 8))),
      width: Math.round(r.width),
      ready: true,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePos();
    // measure again after paint so menu height is known (for flip decision)
    const raf = requestAnimationFrame(updatePos);
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [open, opts.length]);

  const setValue = (next) => {
    if (!isControlled) setInternal(next);
    if (onChange) {
      // emulate native event shape used in codebase: e.target.value
      onChange({ target: { value: next, name } });
    }
  };

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        ref={btnRef}
        type="button"
        name={name}
        disabled={disabled}
        onClick={() => { if (disabled) return; if (!open) updatePos(); setOpen((o) => !o); }}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-full border border-white/[0.55] bg-white/25 px-5 py-3.5 text-sm text-left outline-none ring-brand-500/25 focus:ring-2 backdrop-blur-md transition shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]',
          disabled && 'bg-slate-50 text-slate-400 cursor-not-allowed',
          !selected && 'text-slate-500'
        )}
      >
        <span className="truncate">{selected?.label || placeholder}</span>
        <ChevronDown size={16} className={cn('shrink-0 text-slate-400 transition', open && 'rotate-180')} />
      </button>

      {open && createPortal(
        <div
          ref={menuRef}
          style={{ position: 'fixed', top: pos.top, left: pos.left, width: pos.width, zIndex: 9999, visibility: pos.ready ? 'visible' : 'hidden' }}
          className="max-h-60 overflow-auto rounded-3xl border border-white/[0.55] bg-white/95 py-1.5 shadow-xl backdrop-blur-xl"
        >
          {opts.length === 0 && <div className="px-3 py-2 text-sm text-slate-500">No options</div>}
          {opts.map((opt) => {
            const active = opt.value === currentValue;
            return (
              <button
                type="button"
                key={opt.value + opt.label}
                disabled={opt.disabled}
                onClick={() => { setValue(opt.value); setOpen(false); }}
                className={cn(
                  'flex w-full items-center justify-between px-4 py-2.5 text-sm text-left hover:bg-slate-50',
                  active && 'bg-brand-50 text-brand-700',
                  opt.disabled && 'opacity-50 cursor-not-allowed'
                )}
              >
                <span className="truncate">{opt.label}</span>
                {active && <Check size={14} className="text-brand-600 shrink-0" />}
              </button>
            );
          })}
        </div>,
        document.body
      )}
    </div>
  );
}
