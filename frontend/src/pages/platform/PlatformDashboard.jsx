import { useQuery } from '@tanstack/react-query';
import { Building2, Users, FolderKanban, CheckSquare } from 'lucide-react';
import { platformApi } from '../../api/platform.api.js';
import { StatCard } from '../../components/molecules/StatCard.jsx';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { Badge } from '../../components/atoms/Badge.jsx';
import { LoadingScreen } from '../../components/molecules/LoadingScreen.jsx';

export function PlatformDashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['platform-stats'], queryFn: platformApi.stats });
  const stats = data?.data;

  if (isLoading) return <LoadingScreen />;

  return (
    <div>
      <PageHeader title="Platform Dashboard" description="Overview of all companies and activity across the platform." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Companies" value={stats?.companies?.total ?? 0} icon={Building2} tone="brand" />
        <StatCard label="Active Companies" value={stats?.companies?.active ?? 0} icon={Building2} tone="green" />
        <StatCard label="Users (Memberships)" value={stats?.users?.activeMemberships ?? 0} icon={Users} tone="slate" />
        <StatCard label="Projects / Tasks" value={`${stats?.projects?.total ?? 0} / ${stats?.tasks?.total ?? 0}`} icon={FolderKanban} tone="amber" />
      </div>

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
    </div>
  );
}
