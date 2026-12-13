import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Building2,
  Calendar,
  CheckCircle2,
  KeyRound,
  Link2,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { authApi } from '../../api/auth.api.js';
import { PageHeader } from '../../components/molecules/PageHeader.jsx';
import { Card } from '../../components/atoms/Card.jsx';
import { Badge } from '../../components/atoms/Badge.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { Input } from '../../components/atoms/Input.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';

const formatDate = (value) => (value ? new Date(value).toLocaleString() : '—');
const formatDay = (value) => (value ? new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

function InfoTile({ icon: Icon, label, value, mono = false }) {
  return (
    <div className="rounded-2xl border border-white/70 bg-white/45 p-4">
      <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-400">
        <Icon size={13} />
        {label}
      </div>
      <div className={`mt-2 text-sm text-slate-800 break-words ${mono ? 'font-mono text-xs' : 'font-medium'}`}>{value || '—'}</div>
    </div>
  );
}

export function ProfilePage() {
  const { user, memberships, activeCompany, activeMembership, permissions, isSuperAdmin, refetchMe, logout, mustChangePassword } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: user?.name || '', avatarUrl: user?.avatarUrl || '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setForm({ name: user?.name || '', avatarUrl: user?.avatarUrl || '' });
    setAvatarBroken(false);
  }, [user?.name, user?.avatarUrl]);

  const initials = useMemo(() => {
    const parts = String(user?.name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'U';
    return `${parts[0][0] || ''}${parts.length > 1 ? parts[parts.length - 1][0] : ''}`.toUpperCase();
  }, [user?.name]);

  const roleLabel = isSuperAdmin ? 'Super Admin' : (activeMembership?.isOwner ? 'Owner' : (activeMembership?.role?.name || 'Member'));
  const avatarSrc = user?.avatarUrl;

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await authApi.updateProfile({ name: form.name.trim(), avatarUrl: form.avatarUrl.trim() });
      await refetchMe();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSavingPassword(true);
    try {
      await authApi.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success('Password updated. Please sign in again.');
      setPw({ currentPassword: '', newPassword: '', confirmPassword: '' });
      // The server revoked every session, including this one.
      await logout();
      navigate('/login');
      return;
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update password');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="My Profile"
        description="Manage your personal details, workspace memberships, and account security."
      />

      {mustChangePassword && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900">
          <p className="font-semibold">Set a new password to continue</p>
          <p className="mt-1 text-xs text-amber-800">
            Your current password was chosen by an administrator. Choose a personal password below; you will be signed out and asked to sign in again.
          </p>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-3xl border border-white/70 bg-gradient-to-br from-blue-100 to-sky-50 shadow-[0_12px_30px_rgba(59,130,246,0.18)]">
                {avatarSrc && !avatarBroken ? (
                  <img
                    src={avatarSrc}
                    alt={user?.name || 'Profile avatar'}
                    className="h-full w-full object-cover"
                    onError={() => setAvatarBroken(true)}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-blue-700">{initials}</div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-semibold text-slate-900">{user?.name || 'Your profile'}</h2>
                  <Badge className={user?.isActive ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-slate-200 text-slate-700'}>
                    {user?.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <div className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                  <Mail size={14} />
                  <span className="truncate">{user?.email}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge className="bg-blue-50 text-blue-700 border-blue-200">{roleLabel}</Badge>
                  {activeCompany?.name && <Badge>{activeCompany.name}</Badge>}
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <InfoTile icon={ShieldCheck} label="Platform role" value={isSuperAdmin ? 'Super admin' : 'User'} />
              <InfoTile icon={CheckCircle2} label="Account status" value={user?.isActive ? 'Active' : 'Inactive'} />
              <InfoTile icon={Calendar} label="Member since" value={formatDay(user?.createdAt)} />
              <InfoTile icon={KeyRound} label="Last sign in" value={formatDate(user?.lastLoginAt)} />
            </div>
          </Card>

          <Card className="p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Personal information</h3>
                <p className="mt-1 text-xs text-slate-500">Update how your name and avatar appear across the workspace.</p>
              </div>
              <User size={18} className="text-slate-400" />
            </div>

            <form onSubmit={saveProfile} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Full name">
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} minLength={2} maxLength={80} required />
                </FormField>
                <FormField label="Email" hint="Email changes must be handled by an administrator.">
                  <Input value={user?.email || ''} disabled className="cursor-not-allowed bg-white/15 text-slate-500" />
                </FormField>
              </div>

              <FormField label="Avatar URL" hint="Paste a direct image URL. Leave blank to use your initials.">
                <div className="relative">
                  <Link2 size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={form.avatarUrl}
                    onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })}
                    className="pl-10"
                    placeholder="https://example.com/avatar.png"
                  />
                </div>
              </FormField>

              <div className="flex justify-end">
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile ? 'Saving...' : 'Save profile'}
                </Button>
              </div>
            </form>
          </Card>

          <Card className="p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Workspace memberships</h3>
                <p className="mt-1 text-xs text-slate-500">Companies and roles linked to this account.</p>
              </div>
              <Building2 size={18} className="text-slate-400" />
            </div>

            {memberships.length ? (
              <div className="space-y-3">
                {memberships.map((membership) => {
                  const company = membership.company || {};
                  const isActiveCompany = String(company._id || company.id) === String(activeCompany?._id || activeCompany?.id);
                  return (
                    <div key={membership.id || company._id || company.name} className="flex flex-col gap-3 rounded-2xl border border-white/70 bg-white/45 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900">{company.name || 'Company'}</span>
                          {isActiveCompany && <Badge className="bg-blue-50 text-blue-700 border-blue-200">Active workspace</Badge>}
                          {membership.isOwner && <Badge className="bg-amber-50 text-amber-700 border-amber-200">Owner</Badge>}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{membership.role?.name || 'Member'}</span>
                          {company.slug && <span>• {company.slug}</span>}
                          <span>• {membership.status || 'ACTIVE'}</span>
                        </div>
                      </div>
                      <Badge className={membership.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-slate-200 text-slate-700 border-slate-300'}>
                        {membership.status || 'ACTIVE'}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-blue-200/80 bg-white/35 p-6 text-center text-sm text-slate-500">
                No company memberships yet.
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Change password</h3>
                <p className="mt-1 text-xs text-slate-500">Use at least 12 characters with upper/lowercase letters, a number and a symbol.</p>
              </div>
              <KeyRound size={18} className="text-slate-400" />
            </div>

            <form onSubmit={changePassword} className="space-y-4">
              <FormField label="Current password">
                <Input
                  type="password"
                  value={pw.currentPassword}
                  onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                  autoComplete="current-password"
                  required
                />
              </FormField>
              <FormField label="New password">
                <Input
                  type="password"
                  value={pw.newPassword}
                  onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                  minLength={12}
                  autoComplete="new-password"
                  required
                />
              </FormField>
              <FormField label="Confirm new password">
                <Input
                  type="password"
                  value={pw.confirmPassword}
                  onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })}
                  minLength={12}
                  autoComplete="new-password"
                  required
                />
              </FormField>
              <Button type="submit" className="w-full" disabled={savingPassword}>
                {savingPassword ? 'Updating...' : 'Update password'}
              </Button>
            </form>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">Account details</h3>
              <ShieldCheck size={18} className="text-slate-400" />
            </div>
            <div className="divide-y divide-white/70 text-sm">
              <div className="flex items-start justify-between gap-3 py-2.5">
                <span className="text-slate-500">Account ID</span>
                <span className="max-w-[60%] truncate font-mono text-xs text-slate-700">{user?.id || '—'}</span>
              </div>
              <div className="flex items-start justify-between gap-3 py-2.5">
                <span className="text-slate-500">Active company</span>
                <span className="text-right text-slate-800">{activeCompany?.name || '—'}</span>
              </div>
              <div className="flex items-start justify-between gap-3 py-2.5">
                <span className="text-slate-500">Workspace role</span>
                <span className="text-right text-slate-800">{activeMembership?.role?.name || (activeMembership?.isOwner ? 'Owner' : '—')}</span>
              </div>
              <div className="flex items-start justify-between gap-3 py-2.5">
                <span className="text-slate-500">Permissions</span>
                <span className="text-right text-slate-800">{isSuperAdmin || activeMembership?.isOwner ? 'Full access' : `${permissions.length} granted`}</span>
              </div>
              <div className="flex items-start justify-between gap-3 py-2.5">
                <span className="text-slate-500">Created</span>
                <span className="text-right text-slate-800">{formatDate(user?.createdAt)}</span>
              </div>
            </div>

            <Button variant="secondary" className="mt-4 w-full" onClick={logout}>Sign out</Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
