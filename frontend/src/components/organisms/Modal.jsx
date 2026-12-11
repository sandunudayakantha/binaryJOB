import { X } from 'lucide-react';

export function Modal({ title, open, onClose, children, wide = false }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/5 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`relative w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-[28px] bg-white/[0.35] shadow-[0_25px_80px_rgba(15,23,42,0.12)] border border-white/[0.55] backdrop-blur-2xl`}>
        <div className="flex items-center justify-between border-b border-white/60 px-5 py-4">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <button onClick={onClose} className="rounded-xl p-2 text-slate-500 hover:bg-white/70 border border-transparent hover:border-white/80 transition"><X size={18} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
