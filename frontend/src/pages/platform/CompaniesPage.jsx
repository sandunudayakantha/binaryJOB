import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { platformApi } from '../../api/platform.api.js';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { Badge } from '../../components/atoms/Badge.jsx';
import { Modal } from '../../components/organisms/Modal.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';
import { Input } from '../../components/atoms/Input.jsx';
import { TablePageSkeleton } from '../../components/molecules/Skeletons.jsx';

const emptyForm = {
  name: '', slug: '', contactEmail: '',
  limits: { maxUsers: 10, maxProjects: 10 },
  owner: { name: '', email: '', password: '' },
};

export function CompaniesPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['platform-companies'], queryFn: platformApi.listCompanies });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);

  const createMut = useMutation({
    mutationFn: (payload) => platformApi.createCompany(payload),
    onSuccess: () => { toast.success('Company created'); qc.invalidateQueries({ queryKey: ['platform-companies'] }); qc.invalidateQueries({ queryKey: ['platform-stats'] }); setOpen(false); setForm(emptyForm); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to create company'),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, payload }) => platformApi.updateCompany(id, payload),
    onSuccess: () => { toast.success('Company updated'); qc.invalidateQueries({ queryKey: ['platform-companies'] }); setOpen(false); setEditing(null); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to update company'),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }) => platformApi.setCompanyStatus(id, status),
    onSuccess: () => { toast.success('Company status updated'); qc.invalidateQueries({ queryKey: ['platform-companies'] }); qc.invalidateQueries({ queryKey: ['platform-stats'] }); },
    onError: (e) => toast.error(e?.response?.data?.message || 'Failed to update status'),
  });

  const companies = data?.data || [];

  const openCreate = () => { setEditing(null); setForm(emptyForm); setOpen(true); };
  const openEdit = (c) => {
    setEditing(c);
    setForm({ name: c.name, slug: c.slug, contactEmail: c.contactEmail || '', limits: { maxUsers: c.limits?.maxUsers || 10, maxProjects: c.limits?.maxProjects || 10 }, owner: { name: '', email: '', password: '' } });
    setOpen(true);
  };

  const submit = (e) => {
    e.preventDefault();
    if (editing) {
      updateMut.mutate({ id: editing._id, payload: { name: form.name, slug: form.slug, contactEmail: form.contactEmail, limits: form.limits } });
    } else {
      createMut.mutate(form);
    }
  };

  if (isLoading) return <TablePageSkeleton rows={6} columns={5} />;

  return (
    <div>
      <PageHeader title="Companies" description="Register and manage companies, limits, and active state." action={<Button onClick={openCreate}>Create company</Button>} />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-white/25 text-left text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Company</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Usage</th>
                <th className="px-5 py-3 font-medium">Limits</th>
                <th className="px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/70">
              {companies.map((c) => (
                <tr key={c._id}>
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900">{c.name}</div>
                    <div className="text-xs text-slate-500">{c.slug}</div>
                  </td>
                  <td className="px-5 py-3">
                    <Badge className={c.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-slate-200 text-slate-700 border-slate-300'}>{c.status}</Badge>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{c.usage?.users ?? 0} users / {c.usage?.projects ?? 0} projects</td>
                  <td className="px-5 py-3 text-slate-600">{c.limits?.maxUsers} users / {c.limits?.maxProjects} projects</td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2">
                      <Button variant="secondary" className="px-3 py-1.5" onClick={() => openEdit(c)}>Edit</Button>
                      <Button
                        variant={c.status === 'ACTIVE' ? 'ghost' : 'secondary'}
                        className="px-3 py-1.5"
                        onClick={() => statusMut.mutate({ id: c._id, status: c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' })}
                      >
                        {c.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {!companies.length && <tr><td className="px-5 py-8 text-center text-slate-500" colSpan={5}>No companies yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal title={editing ? 'Edit company' : 'Create company'} open={open} onClose={() => setOpen(false)} wide>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Company name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></FormField>
            <FormField label="Slug"><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto from name if empty" /></FormField>
          </div>
          <FormField label="Contact email"><Input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Max users (members)"><Input type="number" min={1} value={form.limits.maxUsers} onChange={(e) => setForm({ ...form, limits: { ...form.limits, maxUsers: Number(e.target.value) } })} required /></FormField>
            <FormField label="Max projects"><Input type="number" min={1} value={form.limits.maxProjects} onChange={(e) => setForm({ ...form, limits: { ...form.limits, maxProjects: Number(e.target.value) } })} required /></FormField>
          </div>

          {!editing && (
            <>
              <div className="border-t border-slate-200 pt-4">
                <h4 className="text-sm font-semibold text-slate-900">Initial company owner</h4>
                <p className="text-xs text-slate-500 mt-1">Creates/links a global user and assigns them as company owner.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Owner name"><Input value={form.owner.name} onChange={(e) => setForm({ ...form, owner: { ...form.owner, name: e.target.value } })} required /></FormField>
                <FormField label="Owner email"><Input type="email" value={form.owner.email} onChange={(e) => setForm({ ...form, owner: { ...form.owner, email: e.target.value } })} required /></FormField>
              </div>
              <FormField label="Owner password" hint="Used if this email is a new user."><Input type="password" value={form.owner.password} onChange={(e) => setForm({ ...form, owner: { ...form.owner, password: e.target.value } })} required /></FormField>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createMut.isPending || updateMut.isPending}>{editing ? 'Save changes' : 'Create company'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
