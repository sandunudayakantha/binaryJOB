import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { companyApi } from '../../api/company.api.js';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { Badge } from '../../components/atoms/Badge.jsx';
import { Modal } from '../../components/organisms/Modal.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';
import { Input } from '../../components/atoms/Input.jsx';
import { TablePageSkeleton } from '../../components/molecules/Skeletons.jsx';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';

export function WorkflowPage() {
  const { companyId } = useParams();
  const qc = useQueryClient();
  const { permissions } = useAuth();
  const canWriteWorkflow = hasPermission(permissions, 'workflow:write');
  const { data, isLoading } = useQuery({ queryKey: ['task-states', companyId], queryFn: () => companyApi.listStates(companyId) });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', key: '', color: '#64748b', isDefault: false, isTerminal: false });
  const [confirmDelete, setConfirmDelete] = useState(null);

  const createMut = useMutation({
    mutationFn: (payload) => companyApi.createState(companyId, payload),
    onSuccess: () => { toast.success('State created'); qc.invalidateQueries({ queryKey: ['task-states', companyId] }); setOpen(false); setForm({ name: '', key: '', color: '#64748b', isDefault: false, isTerminal: false }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to create state'),
  });
  const deleteMut = useMutation({
    mutationFn: (id) => companyApi.deleteState(companyId, id),
    onSuccess: () => { toast.success('State deleted'); qc.invalidateQueries({ queryKey: ['task-states', companyId] }); setConfirmDelete(null); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to delete state'),
  });
  const seedMut = useMutation({
    mutationFn: () => companyApi.seedDefaultStates(companyId),
    onSuccess: (res) => {
      const created = res?.meta?.created;
      toast.success(res?.message || (created ? `Default states added (${created})` : 'Default states already exist'));
      qc.invalidateQueries({ queryKey: ['task-states', companyId] });
    },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to seed default states'),
  });
  const reorderMut = useMutation({
    mutationFn: (orderedIds) => companyApi.reorderStates(companyId, orderedIds),
    onSuccess: () => { toast.success('State order updated'); qc.invalidateQueries({ queryKey: ['task-states', companyId] }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to reorder states'),
  });
  const updateMut = useMutation({
    mutationFn: ({ stateId, payload }) => companyApi.updateState(companyId, stateId, payload),
    onSuccess: (_res, vars) => {
      const msg = vars?.payload?.isDefault ? 'Default state updated' : vars?.payload?.isTerminal !== undefined ? 'Terminal flag updated' : 'State updated';
      toast.success(msg);
      qc.invalidateQueries({ queryKey: ['task-states', companyId] });
    },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to update state'),
  });

  if (isLoading) return <TablePageSkeleton rows={5} columns={5} />;
  const states = data?.data || [];

  const moveState = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= states.length) return;
    const next = [...states];
    [next[index], next[target]] = [next[target], next[index]];
    reorderMut.mutate(next.map((s) => s._id));
  };

  return (
    <div>
      <PageHeader
        title="Workflow / Task States"
        description="Define task states and the order they appear in project boards."
        action={canWriteWorkflow ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => seedMut.mutate()} disabled={seedMut.isPending}>
              {seedMut.isPending ? 'Seeding...' : 'Seed default states'}
            </Button>
            <Button onClick={() => setOpen(true)}>Add state</Button>
          </div>
        ) : null}
      />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-white/25 text-left text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Order</th>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Key</th>
                <th className="px-5 py-3 font-medium">Flags</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/70">
              {states.map((s, index) => (
                <tr key={s._id}>
                  <td className="px-5 py-3 text-slate-500">{index + 1}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: s.color }} />
                      <span className="font-medium text-slate-900">{s.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{s.key}</td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-2">
                      {canWriteWorkflow ? (
                        <>
                          <button
                            type="button"
                            disabled={updateMut.isPending || s.isDefault}
                            onClick={() => updateMut.mutate({ stateId: s._id, payload: { isDefault: true } })}
                            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                              s.isDefault
                                ? 'bg-blue-100 text-blue-700 border-blue-200'
                                : 'bg-white/50 text-slate-600 border-white/70 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200'
                            } disabled:opacity-60`}
                            title={s.isDefault ? 'This is the default state' : 'Set as default state'}
                          >
                            {s.isDefault ? 'Default' : 'Make default'}
                          </button>
                          <button
                            type="button"
                            disabled={updateMut.isPending}
                            onClick={() => updateMut.mutate({ stateId: s._id, payload: { isTerminal: !s.isTerminal } })}
                            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                              s.isTerminal
                                ? 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                                : 'bg-white/50 text-slate-600 border-white/70 hover:bg-slate-100'
                            } disabled:opacity-60`}
                            title={s.isTerminal ? 'Mark as not terminal' : 'Mark as terminal (e.g. Done)'}
                          >
                            {s.isTerminal ? 'Terminal' : 'Not terminal'}
                          </button>
                        </>
                      ) : (
                        <>
                          {s.isDefault && <Badge className="bg-blue-100 text-blue-700 border-blue-200">Default</Badge>}
                          {s.isTerminal && <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Terminal</Badge>}
                          {!s.isDefault && !s.isTerminal && <span className="text-xs text-slate-400">-</span>}
                        </>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {canWriteWorkflow ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/70 bg-white/50 text-slate-600 hover:bg-white/80 disabled:opacity-40"
                          onClick={() => moveState(index, -1)}
                          disabled={reorderMut.isPending || index === 0}
                          title="Move up"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/70 bg-white/50 text-slate-600 hover:bg-white/80 disabled:opacity-40"
                          onClick={() => moveState(index, 1)}
                          disabled={reorderMut.isPending || index === states.length - 1}
                          title="Move down"
                        >
                          <ArrowDown size={14} />
                        </button>
                        <Button variant="ghost" className="px-3 py-1.5 text-red-600 hover:bg-red-50/70" onClick={() => setConfirmDelete(s)}>Delete</Button>
                      </div>
                    ) : <span className="text-xs text-slate-500">View only</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal title="Add task state" open={open} onClose={() => setOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); createMut.mutate(form); }} className="space-y-4">
          <FormField label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></FormField>
          <FormField label="Key (optional)"><Input value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} placeholder="e.g. in_review" /></FormField>
          <FormField label="Color"><Input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="h-10 p-1" /></FormField>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} /> Default state</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isTerminal} onChange={(e) => setForm({ ...form, isTerminal: e.target.checked })} /> Terminal state (e.g. Done)</label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createMut.isPending}>Add state</Button>
          </div>
        </form>
      </Modal>

      <Modal title="Delete state" open={!!confirmDelete} onClose={() => { if (!deleteMut.isPending) setConfirmDelete(null); }}>
        <div className="space-y-4">
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-800">
            <p className="font-medium">Delete this task state?</p>
            <p className="mt-1">
              {confirmDelete ? <>This will remove <b>{confirmDelete.name}</b> from the workflow. Tasks currently using this state may be affected.</> : 'This action cannot be undone.'}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmDelete(null)} disabled={deleteMut.isPending}>Cancel</Button>
            <Button variant="danger" disabled={deleteMut.isPending} onClick={() => confirmDelete && deleteMut.mutate(confirmDelete._id)}>
              {deleteMut.isPending ? 'Deleting...' : 'Delete state'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
