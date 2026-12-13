import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowRightLeft,
  ArrowUpRight,
  CheckSquare,
  FolderKanban,
  MessageSquare,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  UserPlus,
  Users,
} from 'lucide-react';
import { companyApi } from '../../api/company.api.js';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { StatCard } from '../../components/molecules/StatCard.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { DashboardPageSkeleton, ActivityListSkeleton } from '../../components/molecules/Skeletons.jsx';
import { useAuth } from '../../features/auth/AuthContext.jsx';

const ACTIVITY_META = {
  CREATED: { icon: Plus, className: 'bg-blue-100 text-blue-700' },
  UPDATED: { icon: Pencil, className: 'bg-slate-100 text-slate-600' },
  STATE_CHANGED: { icon: ArrowRightLeft, className: 'bg-amber-100 text-amber-700' },
  NOTE_ADDED: { icon: MessageSquare, className: 'bg-emerald-100 text-emerald-700' },
  ASSIGNED: { icon: UserPlus, className: 'bg-violet-100 text-violet-700' },
  ATTACHMENT_ADDED: { icon: Paperclip, className: 'bg-cyan-100 text-cyan-700' },
  ATTACHMENT_REMOVED: { icon: Paperclip, className: 'bg-rose-100 text-rose-700' },
};

const FALLBACK_META = { icon: Activity, className: 'bg-slate-100 text-slate-600' };

const initialsOf = (name = '') => (
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || '?'
);

const timeAgo = (value) => {
  if (!value) return '';
  const date = new Date(value);
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 45) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${Math.max(minutes, 1)}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
};

const activityAction = (item) => {
  const title = item.taskId?.title || 'a deleted task';
  const task = <span className="font-medium text-slate-900">“{title}”</span>;

  switch (item.type) {
    case 'CREATED':
      return <>created {task}</>;
    case 'UPDATED':
      return <>updated {task}</>;
    case 'ASSIGNED':
      return <>updated assignees on {task}</>;
    case 'NOTE_ADDED':
      return <>added a note to {task}</>;
    case 'ATTACHMENT_ADDED':
      return <>attached images to {task}</>;
    case 'ATTACHMENT_REMOVED':
      return <>removed an attachment from {task}</>;
    case 'STATE_CHANGED': {
      const from = item.fromStateId?.name;
      const to = item.toStateId?.name;
      if (from && to) {
        return (
          <>
            moved {task} from <span className="font-medium text-slate-700">{from}</span> to{' '}
            <span className="font-medium text-slate-700">{to}</span>
          </>
        );
      }
      return <>changed the status of {task}</>;
    }
    default:
      return <>updated {task}</>;
  }
};

export function CompanyDashboard() {
  const { companyId } = useParams();
  const navigate = useNavigate();
  const { activeCompany, activeMembership, isSuperAdmin } = useAuth();
  const roleSlug = activeMembership?.role?.slug;
  const canViewActivity = isSuperAdmin || !!activeMembership?.isOwner || ['owner', 'admin'].includes(roleSlug);

  const statsQ = useQuery({
    queryKey: ['company-stats', companyId],
    queryFn: () => companyApi.stats(companyId),
    enabled: !!companyId,
  });

  const activityQ = useQuery({
    queryKey: ['company-activity', companyId],
    queryFn: () => companyApi.activity(companyId, { limit: 12 }),
    enabled: !!companyId && canViewActivity,
    refetchInterval: 60_000,
  });

  const stats = statsQ.data?.data;
  const activity = activityQ.data?.data || [];

  if (statsQ.isLoading) return <DashboardPageSkeleton canViewActivity={canViewActivity} />;

  return (
    <div>
      <PageHeader title={activeCompany?.name || 'Company Dashboard'} description="Track members, projects, and tasks for this company." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Active members" value={stats?.members ?? 0} icon={Users} tone="brand" />
        <StatCard label="Active projects" value={stats?.projects ?? 0} icon={FolderKanban} tone="amber" />
        <StatCard label="Total tasks" value={stats?.tasks ?? 0} icon={CheckSquare} tone="green" />
      </div>

      {canViewActivity && (
        <Card className="mt-6 p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Recent activity</h3>
              <p className="mt-1 text-xs text-slate-500">The latest actions by your team, newest first.</p>
            </div>
            <button
              type="button"
              onClick={() => activityQ.refetch()}
              disabled={activityQ.isFetching}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/70 bg-white/60 px-3 text-xs font-medium text-slate-600 transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw size={13} className={activityQ.isFetching ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>

          {activityQ.isLoading ? (
            <ActivityListSkeleton />
          ) : activityQ.isError ? (
            <div className="rounded-2xl border border-rose-100 bg-rose-50/70 px-4 py-3 text-sm text-rose-700">Could not load recent activity.</div>
          ) : !activity.length ? (
            <div className="rounded-2xl border border-white/70 bg-white/35 px-4 py-8 text-center text-sm text-slate-500">No activity yet. Task changes will appear here.</div>
          ) : (
            <div className="space-y-2">
              {activity.map((item) => {
                const meta = ACTIVITY_META[item.type] || FALLBACK_META;
                const Icon = meta.icon;
                const actor = item.actorId;
                const project = item.projectId;
                const canOpenProject = !!project?._id;

                return (
                  <button
                    key={item._id}
                    type="button"
                    disabled={!canOpenProject}
                    onClick={() => canOpenProject && navigate(`/c/${companyId}/projects/${project._id}`)}
                    className={`group flex w-full items-start gap-3 rounded-2xl border border-white/70 bg-white/40 px-3 py-3 text-left transition ${
                      canOpenProject ? 'hover:border-blue-200/80 hover:bg-white/70' : 'cursor-default'
                    }`}
                  >
                    <span className="relative mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/80 bg-blue-100/80 text-[11px] font-semibold text-blue-700">
                      {initialsOf(actor?.name)}
                      <span className={`absolute -bottom-1 -right-1 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border border-white ${meta.className}`}>
                        <Icon size={10} />
                      </span>
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-sm leading-snug text-slate-600">
                        <span className="font-semibold text-slate-900">{actor?.name || 'Someone'}</span>{' '}
                        {activityAction(item)}
                      </span>

                      {item.type === 'NOTE_ADDED' && item.note && (
                        <span className="mt-1 block truncate text-xs italic text-slate-500">“{item.note}”</span>
                      )}

                      <span className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        {project && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/60 px-2 py-0.5">
                            <FolderKanban size={10} /> {project.key ? `${project.key} · ${project.name}` : project.name}
                          </span>
                        )}
                        <span title={item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}>{timeAgo(item.createdAt)}</span>
                      </span>
                    </span>

                    {canOpenProject && (
                      <ArrowUpRight size={14} className="mt-1 shrink-0 text-slate-300 transition group-hover:text-blue-500" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
