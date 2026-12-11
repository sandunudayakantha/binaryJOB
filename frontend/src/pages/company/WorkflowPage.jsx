import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { companyApi } from '../../api/company.api.js';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { Badge } from '../../components/atoms/Badge.jsx';
import { Modal } from '../../components/organisms/Modal.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';
import { Input } from '../../components/atoms/Input.jsx';
import { LoadingScreen } from '../../components/molecules/LoadingScreen.jsx';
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

  const createMut = useMutation({
    mutationFn: (payload) => companyApi.createState(companyId, payload),
    onSuccess: () => { toast.success('State created'); qc.invalidateQueries({ queryKey: ['task-states', companyId] }); setOpen(false); setForm({ name: '', key: '', color: '#64748b', isDefault: false, isTerminal: false }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to create state'),
  });
  const deleteMut = useMutation({
    mutationFn: (id) => companyApi.deleteState(companyId, id),
    onSuccess: () => { toast.success('State deleted'); qc.invalidateQueries({ queryKey: ['task-states', companyId] }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to delete state'),
  });

  if (isLoading) return <LoadingScreen />;
  const states = data?.data || [];

  return (
    <div>
      <PageHeader title="Workflow / Task States" description="Define the task states used by projects in this company." action={canWriteWorkflow ? <Button onClick={() => setOpen(true)}>Add state</Button> : null} />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-white/25 text-left text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Key</th>
                <th className="px-5 py-3 font-medium">Flags</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/70">
              {states.map((s) => (
                <tr key={s._id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: s.color }} />
                      <span className="font-medium text-slate-900">{s.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{s.key}</td>
                  <td className="px-5 py-3 flex gap-2">
                    {s.isDefault && <Badge className="bg-blue-100 text-blue-700 border-blue-200">Default</Badge>}
                    {s.isTerminal && <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Terminal</Badge>}
                  </td>
                  <td className="px-5 py-3">
                    {canWriteWorkflow ? <Button variant="ghost" className="px-3 py-1.5 text-red-600 hover:bg-red-50/70" onClick={() => deleteMut.mutate(s._id)}>Delete</Button> : <span className="text-xs text-slate-500">View only</span>}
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
    </div>
  );
}
