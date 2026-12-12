import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';
import { projectsApi } from '../../api/projects.api.js';
import { tasksApi } from '../../api/tasks.api.js';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { Input } from '../../components/atoms/Input.jsx';
import { LoadingScreen } from '../../components/molecules/LoadingScreen.jsx';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';

const emptyRow = () => ({ title: '', description: '' });

export function BulkCreateTasksPage() {
  const { companyId, projectId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { permissions } = useAuth();
  const canCreateTask = hasPermission(permissions, 'tasks:create');

  const projectQ = useQuery({ queryKey: ['project', companyId, projectId], queryFn: () => projectsApi.get(companyId, projectId) });
  const [rows, setRows] = useState([emptyRow(), emptyRow(), emptyRow()]);
  const [saving, setSaving] = useState(false);

  const project = projectQ.data?.data;

  const setRow = (idx, patch) => setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  const addRow = () => setRows((prev) => [...prev, emptyRow()]);
  const removeRow = (idx) => setRows((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== idx)));

  const submit = async (e) => {
    e.preventDefault();
    if (!canCreateTask) return toast.error('You do not have permission to create tasks');
    const payloads = rows
      .map((r) => ({
        title: r.title.trim(),
        description: r.description.trim(),
      }))
      .filter((r) => r.title);

    if (!payloads.length) return toast.error('Add at least one task title');

    setSaving(true);
    let ok = 0;
    const failed = [];
    for (const payload of payloads) {
      try {
        await tasksApi.create(companyId, projectId, payload);
        ok += 1;
      } catch (err) {
        failed.push(payload.title);
      }
    }
    setSaving(false);

    if (ok) {
      qc.invalidateQueries({ queryKey: ['tasks', companyId, projectId] });
      qc.invalidateQueries({ queryKey: ['projects', companyId] });
    }

    if (failed.length) {
      toast.error(`${ok} created, ${failed.length} failed`);
      setRows((prev) => {
        const failedSet = new Set(failed.map((t) => t.toLowerCase()));
        const remaining = prev.filter((r) => failedSet.has(r.title.trim().toLowerCase()));
        return remaining.length ? remaining : [emptyRow()];
      });
      return;
    }

    toast.success(`${ok} task${ok === 1 ? '' : 's'} created`);
    navigate(`/c/${companyId}/projects/${projectId}`);
  };

  if (projectQ.isLoading) return <LoadingScreen />;

  return (
    <div>
      <div className="mb-4">
        <Link to={`/c/${companyId}/projects/${projectId}`} className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft size={16} /> Back to project
        </Link>
      </div>
      <PageHeader
        title={project ? `Bulk create tasks · ${project.name}` : 'Bulk create tasks'}
        description="Add multiple tasks at once. Only rows with a title will be created."
        action={<Button variant="secondary" onClick={addRow}><Plus size={16} /> Add row</Button>}
      />

      {!canCreateTask ? (
        <Card className="p-6 text-sm text-slate-600">You don't have permission to create tasks in this project.</Card>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Card className="p-4 sm:p-5 space-y-3">
            <div className="hidden md:grid grid-cols-[40px_minmax(0,1fr)_minmax(0,1fr)_88px] gap-3 px-1 text-xs font-medium uppercase tracking-wide text-slate-500">
              <div>#</div>
              <div>Title</div>
              <div>Description</div>
              <div></div>
            </div>

            {rows.map((row, idx) => (
              <div key={idx} className="rounded-2xl border border-white/60 bg-white/25 p-3">
                <div className="grid grid-cols-1 md:grid-cols-[40px_minmax(0,1fr)_minmax(0,1fr)_88px] items-center gap-3">
                  <div className="text-sm font-medium text-slate-500 md:text-center">{idx + 1}</div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600 md:hidden">Title *</label>
                    <Input value={row.title} onChange={(e) => setRow(idx, { title: e.target.value })} placeholder="Task title" className="py-2.5" />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600 md:hidden">Description</label>
                    <Input value={row.description} onChange={(e) => setRow(idx, { description: e.target.value })} placeholder="Description" className="py-2.5" />
                  </div>
                  <div className="flex md:justify-end">
                    <button
                      type="button"
                      onClick={() => removeRow(idx)}
                      className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs text-slate-500 hover:bg-white/60 hover:text-red-600 disabled:opacity-50"
                      disabled={rows.length === 1}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </Card>

          <div className="flex items-center justify-between gap-3">
            <Button type="button" variant="secondary" onClick={addRow}><Plus size={16} /> Add another task</Button>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => navigate(`/c/${companyId}/projects/${projectId}`)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Creating tasks...' : 'Create tasks'}</Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
