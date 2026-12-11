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
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';

const PERM_GROUPS = [
  { title: 'Company', items: ['company:switch'] },
  { title: 'Members', items: ['members:read','members:invite','members:update','members:remove'] },
  { title: 'Roles', items: ['roles:read','roles:write'] },
  { title: 'Workflow', items: ['workflow:read','workflow:write'] },
  { title: 'Projects', items: ['projects:read','projects:create','projects:update','projects:delete'] },
  { title: 'Tasks', items: ['tasks:read','tasks:create','tasks:update','tasks:assign','tasks:change_state','tasks:comment'] },
];
const ALL_PERMS = PERM_GROUPS.flatMap((g) => g.items);

export function MembersPage() {
  const { companyId } = useParams();
  const qc = useQueryClient();
  const { permissions } = useAuth();
  const canInvite = hasPermission(permissions, 'members:invite');
  const canUpdate = hasPermission(permissions, 'members:update');
  const membersQ = useQuery({ queryKey: ['members', companyId], queryFn: () => companyApi.listMembers(companyId), enabled: !!companyId });
  const rolesQ = useQuery({ queryKey: ['roles', companyId], queryFn: () => companyApi.listRoles(companyId), enabled: !!companyId });
  const [open, setOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', roleId: '' });
  const [accessForm, setAccessForm] = useState({ roleId: '', grants: [], revokes: [] });

  const addMut = useMutation({
    mutationFn: (payload) => companyApi.addMember(companyId, payload),
    onSuccess: () => { toast.success('Member added'); qc.invalidateQueries({ queryKey: ['members', companyId] }); setOpen(false); setForm({ name: '', email: '', password: '', roleId: '' }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to add member'),
  });

  const updateMut = useMutation({
    mutationFn: ({ memberId, payload }) => companyApi.updateMember(companyId, memberId, payload),
    onSuccess: () => { toast.success('Member updated'); qc.invalidateQueries({ queryKey: ['members', companyId] }); setAccessOpen(false); setEditingMember(null); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to update member'),
  });

  if (membersQ.isLoading || rolesQ.isLoading) return <LoadingScreen />;
  const members = membersQ.data?.data || [];
  const roles = rolesQ.data?.data || [];

  const openAccess = (m) => {
    setEditingMember(m);
    setAccessForm({
      roleId: m.roleId?._id || m.roleId || '',
      grants: m.permissionOverrides?.grant || [],
      revokes: m.permissionOverrides?.revoke || [],
    });
    setAccessOpen(true);
  };

  const effectivePerms = (m, formState) => {
    const role = roles.find((r) => r._id === (formState?.roleId || m.roleId?._id || m.roleId));
    const base = m.isOwner ? ALL_PERMS : (role?.permissions || []);
    const grants = formState?.grants || m.permissionOverrides?.grant || [];
    const revokes = new Set(formState?.revokes || m.permissionOverrides?.revoke || []);
    return Array.from(new Set([...base, ...grants])).filter((p) => !revokes.has(p));
  };

  const toggleAccessPerm = (perm) => {
    if (!editingMember) return;
    const role = roles.find((r) => r._id === accessForm.roleId);
    const base = editingMember.isOwner ? ALL_PERMS : (role?.permissions || []);
    const inBase = base.includes(perm);
    setAccessForm((f) => {
      const grants = new Set(f.grants);
      const revokes = new Set(f.revokes);
      if (inBase) {
        // base gives it: toggle revoke
        if (revokes.has(perm)) revokes.delete(perm); else revokes.add(perm);
        grants.delete(perm);
      } else {
        // not in base: toggle grant
        if (grants.has(perm)) grants.delete(perm); else grants.add(perm);
        revokes.delete(perm);
      }
      return { ...f, grants: Array.from(grants), revokes: Array.from(revokes) };
    });
  };

  const saveAccess = (e) => {
    e.preventDefault();
    if (!editingMember) return;
    updateMut.mutate({
      memberId: editingMember._id,
      payload: {
        roleId: accessForm.roleId,
        permissionOverrides: { grant: accessForm.grants, revoke: accessForm.revokes },
      },
    });
  };

  return (
    <div>
      <PageHeader title="Members" description="Add users, assign roles, and give per-user access (create/view/update/change status etc.)." action={canInvite ? <Button onClick={() => setOpen(true)}>Add member</Button> : null} />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-white/25 text-left text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">User</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Access</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/70">
              {members.map((m) => {
                const eff = effectivePerms(m);
                return (
                  <tr key={m._id}>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{m.userId?.name}</div>
                      <div className="text-xs text-slate-500">{m.userId?.email}</div>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{m.roleId?.name}{m.isOwner ? ' (Owner)' : ''}</td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1 max-w-md">
                        {eff.slice(0, 4).map((p) => <Badge key={p} className="bg-blue-50 text-blue-700 border-blue-200">{p}</Badge>)}
                        {eff.length > 4 && <Badge>+{eff.length - 4}</Badge>}
                        {!eff.length && <span className="text-xs text-slate-500">No access</span>}
                      </div>
                    </td>
                    <td className="px-5 py-3"><Badge className={m.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}>{m.status}</Badge></td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2 whitespace-nowrap min-w-max">
                        {canUpdate && <Button variant="secondary" className="h-9 min-w-[112px] px-4 py-0 text-xs leading-none whitespace-nowrap shrink-0" onClick={() => openAccess(m)}>Edit access</Button>}
                        {canUpdate && <Button variant="secondary" className="h-9 min-w-[112px] px-4 py-0 text-xs leading-none whitespace-nowrap shrink-0" onClick={() => updateMut.mutate({ memberId: m._id, payload: { status: m.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } })}>
                          {m.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                        </Button>}
                        {!canUpdate && <span className="text-xs text-slate-500">View only</span>}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!members.length && <tr><td className="px-5 py-8 text-center text-slate-500" colSpan={5}>No members yet.</td></tr>}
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

      <Modal title={editingMember ? `Edit access: ${editingMember.userId?.name || ''}` : 'Edit access'} open={accessOpen} onClose={() => { setAccessOpen(false); setEditingMember(null); }} wide>
        {editingMember && (
          <form onSubmit={saveAccess} className="space-y-4">
            <FormField label="Role">
              <Select value={accessForm.roleId} onChange={(e) => setAccessForm({ ...accessForm, roleId: e.target.value })}>
                {roles.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
              </Select>
            </FormField>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
              Tip for normal users: give <b>projects:read</b>, <b>tasks:read</b>, <b>tasks:change_state</b> (and optionally <b>tasks:comment</b>). Add <b>company:switch</b> only if they should switch companies from the top bar.
            </div>
            <div className="space-y-4">
              {PERM_GROUPS.map((group) => (
                <div key={group.title}>
                  <div className="mb-2 text-sm font-medium text-slate-800">{group.title}</div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {group.items.map((p) => {
                      const checked = effectivePerms(editingMember, accessForm).includes(p);
                      return (
                        <label key={p} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                          <input type="checkbox" checked={checked} onChange={() => toggleAccessPerm(p)} />
                          <span className="text-slate-700">{p}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => { setAccessOpen(false); setEditingMember(null); }}>Cancel</Button>
              <Button type="submit" disabled={updateMut.isPending}>Save access</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
