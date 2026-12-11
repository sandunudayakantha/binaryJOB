import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';
import { Select } from '../atoms/Select.jsx';

export function Topbar({ title }) {
  const { user, isSuperAdmin, memberships, activeCompanyId, setActiveCompanyId, permissions, activeMembership } = useAuth();
  const roleSlug = activeMembership?.role?.slug;
  const canSwitchCompany =
    !!activeMembership?.isOwner ||
    roleSlug === 'owner' ||
    roleSlug === 'admin' ||
    hasPermission(permissions, ['company:switch', 'company:update']);
  return (
    <header className="mx-3 mt-3 mb-0 flex h-[76px] items-center justify-between rounded-2xl border border-white/20 bg-white/[0.04] px-5 sm:px-6 shadow-[0_4px_14px_rgba(59,130,246,0.02)] backdrop-blur-xl">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">{title || 'Dashboard'}</h2>
        <p className="text-xs text-slate-500 mt-0.5">Manage your workspace with clarity</p>
      </div>
      <div className="flex items-center gap-4">
        {!isSuperAdmin && memberships.length > 1 && canSwitchCompany && (
          <div className="w-56 hidden md:block">
            <Select value={activeCompanyId} onChange={(e) => {
              const id = e.target.value;
              setActiveCompanyId(id);
              if (id) window.location.href = `/c/${id}`;
            }}>
              <option value="">Select company</option>
              {memberships.map((m) => (
                <option key={m.company._id} value={m.company._id}>{m.company.name}</option>
              ))}
            </Select>
          </div>
        )}
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-sm font-medium text-slate-900">{user?.name}</div>
            <div className="text-xs text-slate-500">{isSuperAdmin ? 'Super Admin' : 'Company User'}</div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600/90 text-white font-semibold text-sm shadow-[0_10px_20px_rgba(37,99,235,0.22)]">
            {(user?.name || 'U').slice(0, 1).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  );
}
