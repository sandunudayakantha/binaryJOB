import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = (v) => {
  if (!v) return null;
  const [y, m, d] = v.split('-').map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
};
const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0);

const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const dayNames = ['Su','Mo','Tu','We','Th','Fr','Sa'];

export function DatePicker({ value, onChange, placeholder = 'Select date', className, disabled, name }) {
  const selected = parseISO(value);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => selected || new Date());
  const [pos, setPos] = useState({ top: 0, left: 0, width: 300, ready: false });
  const rootRef = useRef(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => { if (selected) setView(selected); }, [value]);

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
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const width = 300;
    const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8);
    const menuH = menuRef.current?.offsetHeight || 340;
    const gap = 8;
    const spaceBelow = window.innerHeight - r.bottom - gap;
    const spaceAbove = r.top - gap;
    const top = (spaceBelow < menuH && spaceAbove > spaceBelow) ? (r.top - menuH - gap) : (r.bottom + gap);
    setPos({ top: Math.round(top), left: Math.round(left), width, ready: true });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePos();
    const raf = requestAnimationFrame(updatePos);
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [open]);

  const days = useMemo(() => {
    const start = startOfMonth(view);
    const end = endOfMonth(view);
    const cells = [];
    const lead = start.getDay();
    for (let i = 0; i < lead; i++) cells.push(null);
    for (let d = 1; d <= end.getDate(); d++) cells.push(new Date(view.getFullYear(), view.getMonth(), d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [view]);

  const emit = (next) => onChange?.({ target: { value: next, name } });

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        ref={btnRef}
        type="button"
        disabled={disabled}
        onClick={() => { if (disabled) return; if (!open) updatePos(); setOpen((o) => !o); }}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-full border border-white/55 bg-white/25 px-5 py-3.5 text-sm text-left outline-none ring-brand-500/25 focus:ring-2 backdrop-blur-md transition shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]',
          disabled && 'opacity-60 cursor-not-allowed',
          !selected && 'text-slate-500'
        )}
      >
        <span className="truncate">{selected ? selected.toLocaleDateString() : placeholder}</span>
        <span className="flex items-center gap-1 text-slate-500">
          {value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => { e.stopPropagation(); emit(''); }}
              className="rounded-md p-0.5 hover:bg-white/50"
              aria-label="Clear date"
            >
              <X size={14} />
            </span>
          )}
          <CalendarDays size={16} />
        </span>
      </button>

      {open && createPortal(
        <div
          ref={menuRef}
          style={{ position: 'fixed', top: pos.top, left: pos.left, width: pos.width, zIndex: 9999, visibility: pos.ready ? 'visible' : 'hidden' }}
          className="rounded-3xl border border-white/55 bg-white/90 p-3 shadow-xl backdrop-blur-xl"
        >
          <div className="mb-2 flex items-center justify-between">
            <button type="button" className="rounded-xl p-2 hover:bg-white/60" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}>
              <ChevronLeft size={16} className="text-slate-600" />
            </button>
            <div className="text-sm font-semibold text-slate-800">{monthNames[view.getMonth()]} {view.getFullYear()}</div>
            <button type="button" className="rounded-xl p-2 hover:bg-white/60" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}>
              <ChevronRight size={16} className="text-slate-600" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1">
            {dayNames.map((d) => <div key={d} className="py-1 text-center text-[11px] font-medium text-slate-500">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d, i) => {
              if (!d) return <div key={`e-${i}`} className="h-9" />;
              const iso = toISO(d);
              const active = value === iso;
              const isToday = iso === toISO(new Date());
              return (
                <button
                  type="button"
                  key={iso}
                  onClick={() => { emit(iso); setOpen(false); }}
                  className={cn(
                    'h-9 rounded-xl text-sm transition border',
                    active ? 'bg-blue-600/90 text-white border-blue-500/40 shadow-sm' : 'border-transparent hover:bg-white/70 text-slate-700',
                    !active && isToday && 'border-blue-200 text-blue-700 bg-blue-50/60'
                  )}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between">
            <button type="button" className="text-xs text-slate-600 hover:text-slate-900 px-2 py-1 rounded-lg hover:bg-white/60" onClick={() => { const t = new Date(); emit(toISO(t)); setView(t); setOpen(false); }}>Today</button>
            <button type="button" className="text-xs text-slate-600 hover:text-slate-900 px-2 py-1 rounded-lg hover:bg-white/60" onClick={() => { emit(''); setOpen(false); }}>Clear</button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
