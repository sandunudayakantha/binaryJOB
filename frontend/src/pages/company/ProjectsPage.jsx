import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { projectsApi } from '../../api/projects.api.js';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { Badge } from '../../components/atoms/Badge.jsx';
import { Modal } from '../../components/organisms/Modal.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';
import { Input } from '../../components/atoms/Input.jsx';
import { Textarea } from '../../components/atoms/Textarea.jsx';
import { CardsPageSkeleton } from '../../components/molecules/Skeletons.jsx';
import { EmptyState } from '../../components/molecules/EmptyState.jsx';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';

export function ProjectsPage() {
  const { companyId } = useParams();
  const qc = useQueryClient();
  const { permissions } = useAuth();
  const canCreateProject = hasPermission(permissions, 'projects:create');
  const { data, isLoading } = useQuery({ queryKey: ['projects', companyId], queryFn: () => projectsApi.list(companyId) });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', key: '', description: '' });

  const createMut = useMutation({
    mutationFn: (payload) => projectsApi.create(companyId, payload),
    onSuccess: () => { toast.success('Project created'); qc.invalidateQueries({ queryKey: ['projects', companyId] }); setOpen(false); setForm({ name: '', key: '', description: '' }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to create project'),
  });

  if (isLoading) return <CardsPageSkeleton />;
  const projects = data?.data || [];

  return (
    <div>
      <PageHeader title="Projects" description="Create and manage projects. Members can be assigned to multiple projects." action={canCreateProject ? <Button onClick={() => setOpen(true)}>Create project</Button> : null} />
      {projects.length === 0 ? (
        <EmptyState title="No projects yet" description={canCreateProject ? "Create your first project to start tracking tasks." : "No projects available for you yet."} action={canCreateProject ? <Button onClick={() => setOpen(true)}>Create project</Button> : null} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <Link key={p._id} to={`/c/${companyId}/projects/${p._id}`} className="block">
              <Card className="p-5 hover:shadow-md transition">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-slate-500">{p.key}</div>
                    <h3 className="mt-1 text-lg font-semibold text-slate-900">{p.name}</h3>
                  </div>
                  <Badge className={p.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-slate-200 text-slate-700 border-slate-300'}>{p.status}</Badge>
                </div>
                {p.description && <p className="mt-3 text-sm text-slate-600 line-clamp-2">{p.description}</p>}
                <div className="mt-4 flex gap-4 text-xs text-slate-500">
                  <span>{p.stats?.members ?? 0} members</span>
                  <span>{p.stats?.tasks ?? 0} tasks</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal title="Create project" open={open} onClose={() => setOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); createMut.mutate(form); }} className="space-y-4">
          <FormField label="Project name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></FormField>
          <FormField label="Project key" hint="Short key like PROJ (unique within company)"><Input value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase() })} required maxLength={10} /></FormField>
          <FormField label="Description"><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createMut.isPending}>Create project</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
