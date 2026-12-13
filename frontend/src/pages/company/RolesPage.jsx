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
import { CardsPageSkeleton } from '../../components/molecules/Skeletons.jsx';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';
import { PERMISSION_GROUPS, permissionLabel } from '../../utils/permissionCatalog.js';

export function RolesPage() {
  const { companyId } = useParams();
  const qc = useQueryClient();
  const { permissions, isSuperAdmin, activeMembership } = useAuth();
  const canWriteRoles = isSuperAdmin || hasPermission(permissions, 'roles:write');
  // System roles (Owner/Admin/Member) keep their name; only company owners and
  // super admins may tune their permission baseline.
  const canEditSystemRoles = isSuperAdmin || !!activeMembership?.isOwner;
  const { data, isLoading } = useQuery({ queryKey: ['roles', companyId], queryFn: () => companyApi.listRoles(companyId) });
  const [open, setOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [form, setForm] = useState({ name: '', permissions: [] });

  const resetForm = () => { setForm({ name: '', permissions: [] }); setEditingRole(null); };

  const createMut = useMutation({
    mutationFn: (payload) => companyApi.createRole(companyId, payload),
    onSuccess: () => { toast.success('Role created'); qc.invalidateQueries({ queryKey: ['roles', companyId] }); qc.invalidateQueries({ queryKey: ['me'] }); setOpen(false); resetForm(); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to create role'),
  });

  const updateMut = useMutation({
    mutationFn: ({ roleId, payload }) => companyApi.updateRole(companyId, roleId, payload),
    onSuccess: () => { toast.success('Role updated'); qc.invalidateQueries({ queryKey: ['roles', companyId] }); qc.invalidateQueries({ queryKey: ['me'] }); setOpen(false); resetForm(); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to update role'),
  });

  if (isLoading) return <CardsPageSkeleton />;
  const roles = data?.data || [];

  const togglePerm = (p) => setForm((f) => ({ ...f, permissions: f.permissions.includes(p) ? f.permissions.filter((x) => x !== p) : [...f.permissions, p] }));
  const toggleGroup = (group, enabled) => setForm((f) => {
    const keys = group.items.map((item) => item.key);
    const next = f.permissions.filter((p) => !keys.includes(p));
    return { ...f, permissions: enabled ? [...next, ...keys] : next };
  });

  const openCreate = () => { resetForm(); setOpen(true); };
  const openEdit = (role) => {
    setEditingRole(role);
    setForm({ name: role.name || '', permissions: role.permissions || [] });
    setOpen(true);
  };
  const onSubmit = (e) => {
    e.preventDefault();
    const payload = { name: form.name, permissions: form.permissions };
    if (editingRole) updateMut.mutate({ roleId: editingRole._id, payload });
    else createMut.mutate(payload);
  };

  return (
    <div>
      <PageHeader title="Roles" description="Define roles and permissions for company members." action={canWriteRoles ? <Button onClick={openCreate}>Create role</Button> : null} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {roles.map((role) => (
          <Card key={role._id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-900">{role.name}</h3>
                <p className="text-xs text-slate-500 mt-1">{role.slug}</p>
              </div>
              <div className="flex items-center gap-2">
                {role.isSystem && <Badge className="bg-slate-100/80 text-slate-700 border-slate-300/80">System</Badge>}
                {canWriteRoles && (!role.isSystem || canEditSystemRoles) && <Button variant="secondary" className="h-9 px-4 py-0 text-xs leading-none whitespace-nowrap shrink-0" onClick={() => openEdit(role)}>Edit</Button>}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {(role.permissions || []).slice(0, 8).map((p) => <Badge key={p} title={p} className="bg-blue-50/80 text-blue-700 border-blue-200/80">{permissionLabel(p)}</Badge>)}
              {(role.permissions || []).length > 8 && <Badge className="bg-white/70 text-slate-600 border-slate-300/80">+{role.permissions.length - 8} more</Badge>}
              {!(role.permissions || []).length && <span className="text-sm text-slate-500">No permissions</span>}
            </div>
          </Card>
        ))}
      </div>

      <Modal title={editingRole ? 'Edit role access' : 'Create role'} open={open} onClose={() => { setOpen(false); resetForm(); }} wide>
        <form onSubmit={onSubmit} className="space-y-4">
          <FormField label="Role name">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required disabled={!!editingRole?.isSystem} />
          </FormField>
          {editingRole?.isSystem && <p className="text-xs text-slate-500 -mt-2">System role names are fixed, but you can adjust its permissions below.</p>}
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">Permissions</div>
            <p className="mb-3 text-xs text-slate-500">Each toggle controls a specific button or action. The note explains what disappears when the permission is off.</p>
            <div className="max-h-[52vh] space-y-3 overflow-y-auto pr-1">
              {PERMISSION_GROUPS.map((group) => (
                <div key={group.title} className="rounded-2xl border border-white/70 bg-white/35 p-3">
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-800">{group.title}</div>
                      <p className="text-[11px] text-slate-500">{group.description}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button type="button" className="rounded-md border border-white/70 bg-white/70 px-2 py-1 text-[10px] font-medium text-slate-600 hover:bg-white" onClick={() => toggleGroup(group, true)}>All</button>
                      <button type="button" className="rounded-md border border-white/70 bg-white/70 px-2 py-1 text-[10px] font-medium text-slate-600 hover:bg-white" onClick={() => toggleGroup(group, false)}>None</button>
                    </div>
                  </div>
                  <div className="grid gap-2 md:grid-cols-2">
                    {group.items.map((item) => (
                      <label key={item.key} className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-white/45 px-3 py-2 text-sm">
                        <input type="checkbox" className="mt-0.5" checked={form.permissions.includes(item.key)} onChange={() => togglePerm(item.key)} />
                        <span className="min-w-0">
                          <span className="block font-medium text-slate-800">{item.label}</span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">{item.description}</span>
                          <code className="mt-1 block truncate text-[10px] text-slate-400">{item.key}</code>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => { setOpen(false); resetForm(); }}>Cancel</Button>
            <Button type="submit" disabled={createMut.isPending || updateMut.isPending}>{editingRole ? 'Save changes' : 'Create role'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
