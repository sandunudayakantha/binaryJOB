import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Users, FolderKanban, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { platformApi } from '../../api/platform.api.js';
import { StatCard } from '../../components/molecules/StatCard.jsx';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { Badge } from '../../components/atoms/Badge.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { Modal } from '../../components/organisms/Modal.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';
import { Input } from '../../components/atoms/Input.jsx';
import { PlatformDashboardSkeleton } from '../../components/molecules/Skeletons.jsx';
import { Skeleton } from '../../components/atoms/Skeleton.jsx';

export function PlatformDashboard() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['platform-stats'], queryFn: platformApi.stats });
  const requestsQ = useQuery({ queryKey: ['platform-password-reset-requests'], queryFn: () => platformApi.listPasswordResetRequests('PENDING') });
  const [resetOpen, setResetOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const stats = data?.data;

  const resetMut = useMutation({
    mutationFn: () => platformApi.resetUserPassword(resetTarget.userId?._id || resetTarget.userId, { newPassword }),
    onSuccess: () => {
      toast.success('Password reset');
      setResetOpen(false);
      setResetTarget(null);
      setNewPassword('');
      qc.invalidateQueries({ queryKey: ['platform-password-reset-requests'] });
    },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to reset password'),
  });

  const handleReqMut = useMutation({
    mutationFn: ({ requestId, action }) => platformApi.handlePasswordResetRequest(requestId, { action }),
    onSuccess: (_, vars) => {
      toast.success(vars.action === 'reject' ? 'Request dismissed' : 'Request resolved');
      qc.invalidateQueries({ queryKey: ['platform-password-reset-requests'] });
    },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed'),
  });

  if (isLoading) return <PlatformDashboardSkeleton />;

  const resetRequests = requestsQ.data?.data || [];

  return (
    <div>
      <PageHeader title="Platform Dashboard" description="Overview of all companies and activity across the platform." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Companies" value={stats?.companies?.total ?? 0} icon={Building2} tone="brand" />
        <StatCard label="Active Companies" value={stats?.companies?.active ?? 0} icon={Building2} tone="green" />
        <StatCard label="Users (Memberships)" value={stats?.users?.activeMemberships ?? 0} icon={Users} tone="slate" />
        <StatCard label="Projects / Tasks" value={`${stats?.projects?.total ?? 0} / ${stats?.tasks?.total ?? 0}`} icon={FolderKanban} tone="amber" />
      </div>

      <Card className="mt-6 p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Password reset requests</h3>
            <p className="text-xs text-slate-500 mt-1">Company admin/owner requests (and orphan accounts) that require super admin action.</p>
          </div>
          <Badge className={resetRequests.length ? 'bg-amber-100 text-amber-800 border-amber-200' : ''}>{resetRequests.length} pending</Badge>
        </div>
        <div className="space-y-2">
          {requestsQ.isLoading ? (
            Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl border border-white/60 bg-white/40 px-3 py-3">
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-40 max-w-full" />
                  <Skeleton className="h-3 w-56 max-w-full" />
                </div>
                <Skeleton className="h-8 w-28 shrink-0 rounded-full" />
              </div>
            ))
          ) : resetRequests.map((r) => (
            <div key={r._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/70 bg-white/55 px-3 py-3">
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 truncate">{r.name || r.userId?.name || r.email}</div>
                <div className="text-xs text-slate-500 truncate">
                  {r.email}
                  {r.companyIds?.length ? ` • ${r.companyIds.map((c) => c.name).join(', ')}` : ''}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">{r.createdAt ? new Date(r.createdAt).toLocaleString() : ''}</div>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => { setResetTarget(r); setNewPassword(''); setResetOpen(true); }}>
                  <KeyRound size={14} /> Reset password
                </Button>
                <Button size="sm" variant="ghost" onClick={() => handleReqMut.mutate({ requestId: r._id, action: 'reject' })}>Dismiss</Button>
              </div>
            </div>
          ))}
          {!requestsQ.isLoading && !resetRequests.length && <p className="text-sm text-slate-500">No pending reset requests.</p>}
        </div>
      </Card>

      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">Recent companies</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-white/25 text-left text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Slug</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Limits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/70">
              {(stats?.recentCompanies || []).map((c) => (
                <tr key={c._id}>
                  <td className="px-5 py-3 font-medium text-slate-900">{c.name}</td>
                  <td className="px-5 py-3 text-slate-600">{c.slug}</td>
                  <td className="px-5 py-3">
                    <Badge className={c.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-slate-200 text-slate-700 border-slate-300'}>
                      {c.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{c.limits?.maxUsers} users / {c.limits?.maxProjects} projects</td>
                </tr>
              ))}
              {!stats?.recentCompanies?.length && (
                <tr><td className="px-5 py-6 text-slate-500" colSpan={4}>No companies yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal title={resetTarget ? `Reset password • ${resetTarget.name || resetTarget.email}` : 'Reset password'} open={resetOpen} onClose={() => setResetOpen(false)}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); resetMut.mutate(); }}>
          <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-3 text-xs text-slate-600">
            This resets the user's password immediately. They will be asked to choose a new password after signing in. Share the temporary password securely.
          </div>
          <FormField label="New password">
            <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={12} required placeholder="At least 12 characters" />
          </FormField>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={resetMut.isPending || !resetTarget}>{resetMut.isPending ? 'Resetting...' : 'Reset password'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
