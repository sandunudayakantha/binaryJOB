import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { KeyRound } from 'lucide-react';
import { companyApi } from '../../api/company.api.js';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { Badge } from '../../components/atoms/Badge.jsx';
import { Modal } from '../../components/organisms/Modal.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';
import { Input } from '../../components/atoms/Input.jsx';
import { Select } from '../../components/atoms/Select.jsx';
import { TablePageSkeleton } from '../../components/molecules/Skeletons.jsx';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';
import { ALL_PERMISSION_KEYS, PERMISSION_GROUPS } from '../../utils/permissionCatalog.js';

const ALL_PERMS = ALL_PERMISSION_KEYS;

export function MembersPage() {
  const { companyId } = useParams();
  const qc = useQueryClient();
  const { permissions } = useAuth();
  const canInvite = hasPermission(permissions, 'members:invite');
  const canUpdate = hasPermission(permissions, 'members:update');
  const membersQ = useQuery({ queryKey: ['members', companyId], queryFn: () => companyApi.listMembers(companyId), enabled: !!companyId });
  const rolesQ = useQuery({ queryKey: ['roles', companyId], queryFn: () => companyApi.listRoles(companyId), enabled: !!companyId });
  const resetReqQ = useQuery({
    queryKey: ['password-reset-requests', companyId],
    queryFn: () => companyApi.listPasswordResetRequests(companyId, 'PENDING'),
    enabled: !!companyId && canUpdate,
  });
  const [open, setOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', roleId: '' });
  const [accessForm, setAccessForm] = useState({ roleId: '', grants: [], revokes: [] });
  const [resetOpen, setResetOpen] = useState(false);
  const [resetMember, setResetMember] = useState(null);
  const [resetPassword, setResetPassword] = useState('');

  const addMut = useMutation({
    mutationFn: (payload) => companyApi.addMember(companyId, payload),
    onSuccess: () => { toast.success('Member added'); qc.invalidateQueries({ queryKey: ['members', companyId] }); setOpen(false); setForm({ name: '', email: '', password: '', roleId: '' }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to add member'),
  });

  const updateMut = useMutation({
    mutationFn: ({ memberId, payload }) => companyApi.updateMember(companyId, memberId, payload),
    onSuccess: () => { toast.success('Member updated'); qc.invalidateQueries({ queryKey: ['members', companyId] }); qc.invalidateQueries({ queryKey: ['me'] }); setAccessOpen(false); setEditingMember(null); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to update member'),
  });

  const resetPasswordMut = useMutation({
    mutationFn: () => companyApi.resetMemberPassword(companyId, resetMember._id, { newPassword: resetPassword }),
    onSuccess: () => {
      toast.success('Password reset successfully');
      setResetOpen(false); setResetMember(null); setResetPassword('');
      qc.invalidateQueries({ queryKey: ['password-reset-requests', companyId] });
    },
    onError: (e) => {
      const code = e?.response?.data?.code;
      if (code === 'CROSS_TENANT_PASSWORD_RESET') {
        toast.error('This user belongs to other companies. Ask them to use “Forgot password” so a platform admin can reset it.');
      } else {
        toast.error(e?.response?.data?.message || 'Failed to reset password');
      }
    },
  });

  const handleResetReqMut = useMutation({
    mutationFn: ({ requestId, action }) => companyApi.handlePasswordResetRequest(companyId, requestId, { action }),
    onSuccess: (_, vars) => {
      toast.success(vars.action === 'reject' ? 'Request rejected' : 'Request marked resolved');
      qc.invalidateQueries({ queryKey: ['password-reset-requests', companyId] });
    },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed'),
  });

  if (membersQ.isLoading || rolesQ.isLoading) return <TablePageSkeleton rows={6} columns={5} />;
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

  const resetRequests = resetReqQ.data?.data || [];
  const openReset = (m) => { setResetMember(m); setResetPassword(''); setResetOpen(true); };
  const isAdminLike = (m) => !!m?.isOwner || ['owner', 'admin'].includes(m?.roleId?.slug);

  return (
    <div>
      <PageHeader title="Members" description="Add users, assign roles, and give per-user access (create/view/update/change status etc.)." action={canInvite ? <Button onClick={() => setOpen(true)}>Add member</Button> : null} />

      {canUpdate && resetRequests.length > 0 && (
        <Card className="p-4 mb-5 border-amber-200/70 bg-amber-50/40">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Password reset requests</h3>
              <p className="text-xs text-slate-500">Users requested a password reset from the login screen.</p>
            </div>
            <Badge className="bg-amber-100 text-amber-800 border-amber-200">{resetRequests.length} pending</Badge>
          </div>
          <div className="space-y-2">
            {resetRequests.map((r) => {
              const member = members.find((m) => String(m.userId?._id || m.userId) === String(r.userId?._id || r.userId));
              return (
                <div key={r._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/70 bg-white/60 px-3 py-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-800 truncate">{r.name || r.userId?.name || r.email}</div>
                    <div className="text-xs text-slate-500 truncate">{r.email}{r.createdAt ? ` • ${new Date(r.createdAt).toLocaleString()}` : ''}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {member && !isAdminLike(member) ? (
                      <Button size="sm" variant="secondary" onClick={() => openReset(member)}><KeyRound size={14} /> Reset password</Button>
                    ) : (
                      <span className="text-xs text-slate-500">Admin/owner reset needs super admin</span>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => handleResetReqMut.mutate({ requestId: r._id, action: 'reject' })}>Dismiss</Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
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
                        {canUpdate && <Button variant="secondary" className="h-9 min-w-[96px] px-3 py-0 text-xs leading-none whitespace-nowrap shrink-0" onClick={() => openAccess(m)}>Edit access</Button>}
                        {canUpdate && (
                          <Button
                            variant="secondary"
                            className={`h-9 min-w-[116px] px-3 py-0 text-xs leading-none whitespace-nowrap shrink-0 ${isAdminLike(m) ? 'opacity-50 cursor-not-allowed' : ''}`}
                            onClick={() => !isAdminLike(m) && openReset(m)}
                            disabled={isAdminLike(m)}
                            title={isAdminLike(m) ? 'Admin/owner passwords must be reset by super admin' : 'Reset member password'}
                          >
                            Reset password
                          </Button>
                        )}
                        {canUpdate && <Button variant="secondary" className="h-9 min-w-[96px] px-3 py-0 text-xs leading-none whitespace-nowrap shrink-0" onClick={() => updateMut.mutate({ memberId: m._id, payload: { status: m.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } })}>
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
          <FormField label="Password" hint="Required for new users (12+ characters, mixed case, number, symbol). Existing users can be added by email."><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={12} /></FormField>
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

      <Modal title={resetMember ? `Reset password • ${resetMember.userId?.name || resetMember.userId?.email || ''}` : 'Reset password'} open={resetOpen} onClose={() => setResetOpen(false)}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); resetPasswordMut.mutate(); }}>
          <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-3 text-xs text-slate-600">
            Set a new password for this member. Admin/owner passwords can only be reset by a super admin. Members who also belong to other companies must use “Forgot password”. They will be asked to choose a new password after signing in.
          </div>
          <FormField label="New password">
            <Input type="password" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} minLength={12} required placeholder="At least 12 characters" />
          </FormField>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={resetPasswordMut.isPending || !resetMember}>{resetPasswordMut.isPending ? 'Resetting...' : 'Reset password'}</Button>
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
              Tip for normal users: give <b>projects:read</b>, <b>tasks:read</b>, <b>tasks:change_state</b> (and optionally <b>tasks:comment</b>, <b>tasks:attach</b>). Leave <b>tasks:manage</b> off so status and notes only work on tasks assigned to them, and leave <b>tasks:update</b> off if other tasks should stay view-only.
            </div>
            <div className="space-y-4">
              {PERMISSION_GROUPS.map((group) => (
                <div key={group.title} className="rounded-2xl border border-white/70 bg-white/35 p-3">
                  <div className="mb-2">
                    <div className="text-sm font-medium text-slate-800">{group.title}</div>
                    <p className="text-[11px] text-slate-500">{group.description}</p>
                  </div>
                  <div className="grid gap-2 md:grid-cols-2">
                    {group.items.map((item) => {
                      const checked = effectivePerms(editingMember, accessForm).includes(item.key);
                      return (
                        <label key={item.key} className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-white/45 px-3 py-2 text-sm">
                          <input type="checkbox" className="mt-0.5" checked={checked} onChange={() => toggleAccessPerm(item.key)} />
                          <span className="min-w-0">
                            <span className="block font-medium text-slate-800">{item.label}</span>
                            <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">{item.description}</span>
                            <code className="mt-1 block truncate text-[10px] text-slate-400">{item.key}</code>
                          </span>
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
