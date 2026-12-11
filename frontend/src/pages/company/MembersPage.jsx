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
import { Select } from '../../components/atoms/Select.jsx';
import { LoadingScreen } from '../../components/molecules/LoadingScreen.jsx';

export function MembersPage() {
  const { companyId } = useParams();
  const qc = useQueryClient();
  const membersQ = useQuery({ queryKey: ['members', companyId], queryFn: () => companyApi.listMembers(companyId), enabled: !!companyId });
  const rolesQ = useQuery({ queryKey: ['roles', companyId], queryFn: () => companyApi.listRoles(companyId), enabled: !!companyId });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', roleId: '' });

  const addMut = useMutation({
    mutationFn: (payload) => companyApi.addMember(companyId, payload),
    onSuccess: () => { toast.success('Member added'); qc.invalidateQueries({ queryKey: ['members', companyId] }); setOpen(false); setForm({ name: '', email: '', password: '', roleId: '' }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to add member'),
  });

  const updateMut = useMutation({
    mutationFn: ({ memberId, payload }) => companyApi.updateMember(companyId, memberId, payload),
    onSuccess: () => { toast.success('Member updated'); qc.invalidateQueries({ queryKey: ['members', companyId] }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to update member'),
  });

  if (membersQ.isLoading || rolesQ.isLoading) return <LoadingScreen />;
  const members = membersQ.data?.data || [];
  const roles = rolesQ.data?.data || [];

  return (
    <div>
      <PageHeader title="Members" description="Add users to this company and assign roles. A user can belong to multiple companies." action={<Button onClick={() => setOpen(true)}>Add member</Button>} />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">User</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => (
                <tr key={m._id}>
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900">{m.userId?.name}</div>
                    <div className="text-xs text-slate-500">{m.userId?.email}</div>
                  </td>
                  <td className="px-5 py-3 text-slate-700">{m.roleId?.name}{m.isOwner ? ' (Owner)' : ''}</td>
                  <td className="px-5 py-3"><Badge className={m.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}>{m.status}</Badge></td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2">
                      <Button variant="secondary" className="px-3 py-1.5" onClick={() => updateMut.mutate({ memberId: m._id, payload: { status: m.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } })}>
                        {m.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {!members.length && <tr><td className="px-5 py-8 text-center text-slate-500" colSpan={4}>No members yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal title="Add member" open={open} onClose={() => setOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); addMut.mutate(form); }} className="space-y-4">
          <FormField label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></FormField>
          <FormField label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></FormField>
          <FormField label="Password" hint="Required for new users. Existing users can be added by email."><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></FormField>
          <FormField label="Role">
            <Select value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })} required>
              <option value="">Select role</option>
              {roles.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
            </Select>
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={addMut.isPending}>Add member</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
