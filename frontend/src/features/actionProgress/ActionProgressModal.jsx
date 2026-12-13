import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import {
  subscribeActionState,
  getActionState,
  dismissAction,
} from './actionProgressStore.js';

function LoadingOrb() {
  return (
    <span className="relative inline-flex h-16 w-16 items-center justify-center">
      <span className="absolute inset-0 rounded-full bg-blue-100/80" />
      <span className="absolute inset-0 rounded-full border-2 border-blue-200/70" />
      <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand-600 border-r-brand-400" />
      <span className="relative h-2.5 w-2.5 rounded-full bg-brand-600" />
    </span>
  );
}

function SuccessMark() {
  return (
    <span className="relative inline-flex h-16 w-16 items-center justify-center action-pop">
      <span className="absolute inset-0 rounded-full bg-emerald-100" />
      <span className="absolute inset-0 rounded-full border border-emerald-300/70 action-ring" />
      <svg
        viewBox="0 0 52 52"
        className="relative h-9 w-9 text-emerald-600"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path className="action-check" d="M14 27l8 8 16-17" />
      </svg>
    </span>
  );
}

function ErrorMark() {
  return (
    <span className="relative inline-flex h-16 w-16 items-center justify-center action-pop">
      <span className="absolute inset-0 rounded-full bg-rose-100" />
      <span className="absolute inset-0 rounded-full border border-rose-300/70 action-ring" />
      <AlertTriangle className="relative h-8 w-8 text-rose-600" />
    </span>
  );
}

export function ActionProgressModal() {
  const [state, setState] = useState(getActionState());

  useEffect(() => subscribeActionState(setState), []);

  // Prevent background scrolling while the modal is visible.
  useEffect(() => {
    if (!state.visible) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [state.visible]);

  if (!state.visible || state.status === 'idle') return null;

  const isError = state.status === 'error';
  const isSuccess = state.status === 'success';
  const title = isSuccess ? 'Done' : isError ? 'Something went wrong' : 'Working…';
  const subtitle = isSuccess
    ? state.label
    : isError
      ? state.message
      : state.label || 'Please wait while we save your changes.';

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-live="assertive"
    >
      <div
        className="absolute inset-0 bg-slate-900/20 backdrop-blur-[3px]"
        onClick={isError ? dismissAction : undefined}
      />

      <div className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-white/70 bg-white/80 p-7 text-center shadow-[0_30px_80px_rgba(15,23,42,0.22)] backdrop-blur-2xl">
        {isError && (
          <button
            type="button"
            onClick={dismissAction}
            className="absolute right-3 top-3 rounded-full p-1.5 text-slate-500 transition hover:bg-white/80 hover:text-slate-800"
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
        )}

        <div className="mx-auto flex h-16 w-16 items-center justify-center">
          {isSuccess ? <SuccessMark /> : isError ? <ErrorMark /> : <LoadingOrb />}
        </div>

        <h3 className="mt-5 text-lg font-semibold tracking-tight text-slate-900">{title}</h3>
        <p className="mt-1.5 text-sm text-slate-600 break-words">{subtitle}</p>

        {state.status === 'loading' && (
          <div className="mx-auto mt-5 h-1.5 w-40 overflow-hidden rounded-full bg-blue-100">
            <div className="action-progress-bar h-full rounded-full bg-gradient-to-r from-brand-500 to-sky-400" />
          </div>
        )}

        {isSuccess && (
          <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-600">
            Completed
          </p>
        )}

        {isError && (
          <button
            type="button"
            onClick={dismissAction}
            className="mt-5 inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Close
          </button>
        )}
      </div>
    </div>
  );
}
