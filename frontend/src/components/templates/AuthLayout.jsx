import { Outlet } from 'react-router-dom';

export function AuthLayout() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#eef6ff] text-slate-900">
      {/* Light blue/white background */}
      <div className="absolute inset-0 bg-gradient-to-br from-white via-[#edf5ff] to-[#dcebff]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(147,197,253,0.45),transparent_32%),radial-gradient(circle_at_85%_25%,rgba(191,219,254,0.7),transparent_30%),radial-gradient(circle_at_50%_85%,rgba(219,234,254,0.9),transparent_38%)]" />
      <div className="absolute -top-20 -left-16 h-72 w-72 rounded-full bg-white/80 blur-3xl" />
      <div className="absolute top-1/4 -right-16 h-96 w-96 rounded-full bg-blue-200/50 blur-3xl" />
      <div className="absolute -bottom-20 left-1/3 h-80 w-80 rounded-full bg-sky-100/90 blur-3xl" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.55),rgba(255,255,255,0.15))]" />

      <div className="relative z-10 flex min-h-screen items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-3xl border border-white/80 bg-white/[0.55] text-blue-700 shadow-[0_10px_30px_rgba(59,130,246,0.15)] backdrop-blur-xl">
              <span className="text-base font-bold tracking-wide">BJ</span>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">BinaryJOB</h1>
            <p className="mt-2 text-sm text-slate-600">Team task management, simplified.</p>
          </div>

          <div className="relative rounded-[36px] border border-white/80 bg-white/[0.45] p-6 sm:p-7 shadow-[0_20px_60px_rgba(59,130,246,0.12)] backdrop-blur-2xl">
            {/* liquid highlights */}
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />
            <div className="pointer-events-none absolute -top-10 right-10 h-28 w-28 rounded-full bg-white/80 blur-2xl" />
            <div className="pointer-events-none absolute left-6 top-8 h-20 w-20 rounded-full bg-blue-100/70 blur-2xl" />
            <div className="pointer-events-none absolute inset-0 rounded-[36px] ring-1 ring-white/60" />
            <Outlet />
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            Secure workspace access for your team
          </p>
        </div>
      </div>
    </div>
  );
}
