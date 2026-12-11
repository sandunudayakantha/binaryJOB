import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { Users, FolderKanban, CheckSquare } from 'lucide-react';
import { companyApi } from '../../api/company.api.js';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { StatCard } from '../../components/molecules/StatCard.jsx';
import { LoadingScreen } from '../../components/molecules/LoadingScreen.jsx';
import { useAuth } from '../../features/auth/AuthContext.jsx';

export function CompanyDashboard() {
  const { companyId } = useParams();
  const { activeCompany } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['company-stats', companyId],
    queryFn: () => companyApi.stats(companyId),
    enabled: !!companyId,
  });
  const stats = data?.data;
  if (isLoading) return <LoadingScreen />;

  return (
    <div>
      <PageHeader title={activeCompany?.name || 'Company Dashboard'} description="Track members, projects, and tasks for this company." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Active members" value={stats?.members ?? 0} icon={Users} tone="brand" />
        <StatCard label="Active projects" value={stats?.projects ?? 0} icon={FolderKanban} tone="amber" />
        <StatCard label="Total tasks" value={stats?.tasks ?? 0} icon={CheckSquare} tone="green" />
      </div>
    </div>
  );
}
