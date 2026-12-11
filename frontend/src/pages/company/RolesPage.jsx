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

const PERMS = [
  'members:read','members:invite','members:update','members:remove',
  'roles:read','roles:write','workflow:read','workflow:write',
  'projects:read','projects:create','projects:update','projects:delete',
  'tasks:read','tasks:create','tasks:update','tasks:assign','tasks:change_state','tasks:comment',
];

export function RolesPage() {
  const { companyId } = useParams();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['roles', companyId], queryFn: () => companyApi.listRoles(companyId) });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', permissions: [] });

  const createMut = useMutation({
    mutationFn: (payload) => companyApi.createRole(companyId, payload),
    onSuccess: () => { toast.success('Role created'); qc.invalidateQueries({ queryKey: ['roles', companyId] }); setOpen(false); setForm({ name: '', permissions: [] }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to create role'),
  });

  if (isLoading) return <LoadingScreen />;
  const roles = data?.data || [];

  const togglePerm = (p) => setForm((f) => ({ ...f, permissions: f.permissions.includes(p) ? f.permissions.filter((x) => x !== p) : [...f.permissions, p] }));

  return (
    <div>
      <PageHeader title="Roles" description="Define roles and permissions for company members." action={<Button onClick={() => setOpen(true)}>Create role</Button>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {roles.map((role) => (
          <Card key={role._id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-900">{role.name}</h3>
                <p className="text-xs text-slate-500 mt-1">{role.slug}</p>
              </div>
              {role.isSystem && <Badge className="bg-slate-100 text-slate-700">System</Badge>}
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {(role.permissions || []).slice(0, 8).map((p) => <Badge key={p} className="bg-blue-50 text-blue-700">{p}</Badge>)}
              {(role.permissions || []).length > 8 && <Badge>+{role.permissions.length - 8} more</Badge>}
            </div>
          </Card>
        ))}
      </div>

      <Modal title="Create role" open={open} onClose={() => setOpen(false)} wide>
        <form onSubmit={(e) => { e.preventDefault(); createMut.mutate(form); }} className="space-y-4">
          <FormField label="Role name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></FormField>
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">Permissions</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PERMS.map((p) => (
                <label key={p} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <input type="checkbox" checked={form.permissions.includes(p)} onChange={() => togglePerm(p)} />
                  <span className="text-slate-700">{p}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createMut.isPending}>Create role</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
