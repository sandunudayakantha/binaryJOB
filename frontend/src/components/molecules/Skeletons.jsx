import { Skeleton } from '../atoms/Skeleton.jsx';
import { Card } from '../atoms/Card.jsx';

const range = (count) => Array.from({ length: count });

export function SkeletonPageHeader({ withAction = true }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-2">
        <Skeleton className="h-8 w-52 max-w-full rounded-xl" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      {withAction && <Skeleton className="h-10 w-32 rounded-full" />}
    </div>
  );
}

export function StatCardsSkeleton({
  count = 3,
  gridClassName = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3',
}) {
  return (
    <div className={gridClassName}>
      {range(count).map((_, i) => (
        <div key={i} className="card p-5">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-7 w-16" />
            </div>
            <Skeleton className="h-11 w-11 rounded-2xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({
  count = 6,
  gridClassName = 'grid gap-4 md:grid-cols-2 xl:grid-cols-3',
}) {
  return (
    <div className={gridClassName}>
      {range(count).map((_, i) => (
        <div key={i} className="card space-y-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3 w-12" />
              <Skeleton className="h-5 w-3/4" />
            </div>
            <Skeleton className="h-6 w-16 shrink-0 rounded-full" />
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <div className="flex gap-4 pt-1">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, columns = 5 }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-white/25">
            <tr>
              {range(columns).map((_, i) => (
                <th key={i} className="px-5 py-3">
                  <Skeleton className="h-3.5 w-16" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/70">
            {range(rows).map((_, r) => (
              <tr key={r}>
                {range(columns).map((_, c) => (
                  <td key={c} className="px-5 py-3">
                    {c === 0 ? (
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-36 max-w-full" />
                        <Skeleton className="h-3 w-48 max-w-full" />
                      </div>
                    ) : (
                      <Skeleton className={c === columns - 1 ? 'h-4 w-24' : 'h-4 w-20'} />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function ActivityListSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-2">
      {range(rows).map((_, i) => (
        <div
          key={i}
          className="flex items-start gap-3 rounded-2xl border border-white/60 bg-white/30 px-3 py-3"
        >
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3.5 w-full max-w-md" />
            <div className="flex gap-2">
              <Skeleton className="h-4 w-24 rounded-full" />
              <Skeleton className="h-4 w-14" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ActivityCardSkeleton({ rows = 5 }) {
  return (
    <Card className="mt-6 p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3 w-56 max-w-full" />
        </div>
        <Skeleton className="h-8 w-24 rounded-full" />
      </div>
      <ActivityListSkeleton rows={rows} />
    </Card>
  );
}

export function DashboardPageSkeleton({ canViewActivity = true }) {
  return (
    <div>
      <SkeletonPageHeader withAction={false} />
      <StatCardsSkeleton count={3} />
      {canViewActivity && <ActivityCardSkeleton />}
    </div>
  );
}

export function CardsPageSkeleton() {
  return (
    <div>
      <SkeletonPageHeader />
      <CardGridSkeleton count={6} />
    </div>
  );
}

export function TablePageSkeleton({ rows = 6, columns = 5 }) {
  return (
    <div>
      <SkeletonPageHeader />
      <TableSkeleton rows={rows} columns={columns} />
    </div>
  );
}

export function PlatformDashboardSkeleton() {
  return (
    <div>
      <SkeletonPageHeader withAction={false} />
      <StatCardsSkeleton
        count={4}
        gridClassName="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      />

      <Card className="mt-6 p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="space-y-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <div className="space-y-2">
          {range(3).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl border border-white/60 bg-white/40 px-3 py-3"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-40 max-w-full" />
                <Skeleton className="h-3 w-56 max-w-full" />
              </div>
              <Skeleton className="h-8 w-28 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <Skeleton className="h-5 w-40" />
        </div>
        <div className="space-y-0 divide-y divide-white/70">
          {range(5).map((_, i) => (
            <div key={i} className="grid grid-cols-4 gap-4 px-5 py-3">
              <Skeleton className="h-4 w-32 max-w-full" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-4 w-28" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function ProjectBoardSkeleton() {
  return (
    <div className="grid gap-4 xl:grid-cols-4 lg:grid-cols-2">
      {range(4).map((_, col) => (
        <div
          key={col}
          className="min-h-[220px] rounded-2xl border border-white/50 bg-white/20 p-3"
        >
          <div className="mb-3 flex items-center justify-between rounded-xl border border-white/50 bg-white/55 px-3 py-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-2.5 w-2.5 rounded-full" />
              <Skeleton className="h-4 w-20" />
            </div>
            <Skeleton className="h-5 w-6 rounded-full" />
          </div>
          <div className="space-y-2">
            {range(3).map((_, card) => (
              <div
                key={card}
                className="space-y-2 rounded-xl border border-white/60 bg-white/40 p-3"
              >
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-2/3" />
                <div className="flex justify-between pt-1">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProjectDetailPageSkeleton() {
  return (
    <div>
      <SkeletonPageHeader />
      <Card className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {range(3).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </Card>
      <div className="mb-4 flex flex-wrap gap-2">
        {range(4).map((_, i) => (
          <Skeleton key={i} className="h-6 w-28 rounded-full" />
        ))}
      </div>
      <ProjectBoardSkeleton />
    </div>
  );
}

export function TaskDetailSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="h-8 w-16 rounded-full" />
      </div>
      <div className="space-y-2 rounded-2xl border border-white/60 bg-white/35 p-4">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-5/6" />
        <Skeleton className="h-3.5 w-3/4" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" />
        {range(3).map((_, i) => (
          <div
            key={i}
            className="space-y-2 rounded-xl border border-white/60 bg-white/40 px-3 py-2"
          >
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-3 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function MyTasksPageSkeleton() {
  return (
    <div>
      <SkeletonPageHeader withAction={false} />
      <Card className="mb-4 max-w-sm p-4">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      </Card>
      <div className="space-y-6">
        {range(2).map((_, g) => (
          <div key={g}>
            <Skeleton className="mb-3 h-4 w-32" />
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {range(3).map((_, c) => (
                <div key={c} className="card space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-4 w-40 max-w-full" />
                    </div>
                    <Skeleton className="h-6 w-16 shrink-0 rounded-full" />
                  </div>
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                  <Skeleton className="h-9 w-full rounded-xl" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BulkCreatePageSkeleton() {
  return (
    <div>
      <Skeleton className="mb-4 h-4 w-32" />
      <SkeletonPageHeader withAction={false} />
      <Card className="space-y-3 p-4 sm:p-5">
        {range(3).map((_, i) => (
          <div key={i} className="rounded-2xl border border-white/60 bg-white/25 p-3">
            <div className="grid items-center gap-3 md:grid-cols-[40px_minmax(0,1fr)_minmax(0,1fr)_88px]">
              <Skeleton className="h-4 w-6" />
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-8 w-16 rounded-xl" />
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function AppShellSkeleton() {
  return (
    <div className="relative flex h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 left-20 h-72 w-72 rounded-full bg-white/70 blur-3xl" />
        <div className="absolute top-1/3 right-10 h-80 w-80 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-sky-100/70 blur-3xl" />
      </div>
      <aside className="relative hidden w-64 shrink-0 border-r border-white/40 bg-white/15 p-4 lg:block">
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-9 rounded-xl" />
          <Skeleton className="h-5 w-28" />
        </div>
        <div className="mt-8 space-y-2">
          {range(7).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full rounded-xl" />
          ))}
        </div>
      </aside>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-white/40 px-4 sm:px-6">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-[1600px]">
            <SkeletonPageHeader />
            <StatCardsSkeleton />
            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {range(3).map((_, i) => (
                <div key={i} className="card h-40" />
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
