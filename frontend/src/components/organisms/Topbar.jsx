import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';
import { Select } from '../atoms/Select.jsx';
import { NotificationsMenu } from './NotificationsMenu.jsx';

export function Topbar({ title }) {
  const { user, isSuperAdmin, memberships, activeCompanyId, setActiveCompanyId, permissions, activeMembership } = useAuth();
  const roleSlug = activeMembership?.role?.slug;
  const canSwitchCompany =
    !!activeMembership?.isOwner ||
    roleSlug === 'owner' ||
    roleSlug === 'admin' ||
    hasPermission(permissions, ['company:switch', 'company:update']);

  return (
    <header className="relative z-40 mx-3 mt-3 mb-0 flex h-[76px] items-center justify-between rounded-2xl border border-white/20 bg-white/[0.04] px-5 sm:px-6 shadow-[0_4px_14px_rgba(59,130,246,0.02)] backdrop-blur-xl">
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
              window.location.href = `/c/${id}`;
            }}>
              {memberships.map((m) => (
                <option key={m.company._id} value={m.company._id}>{m.company.name}</option>
              ))}
            </Select>
          </div>
        )}
        <NotificationsMenu />
        <Link
          to="/profile"
          className="flex items-center gap-3 rounded-2xl border border-transparent px-2 py-1 transition hover:border-white/60 hover:bg-white/40"
          title="Open my profile"
        >
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-slate-800">{user?.name}</p>
            <p className="text-xs text-slate-500">{isSuperAdmin ? 'Super Admin' : (activeMembership?.role?.name || 'Member')}</p>
          </div>
          <div className="h-10 w-10 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-700 font-semibold overflow-hidden">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user?.name || 'Profile'} className="h-full w-full object-cover" />
            ) : (
              user?.name?.[0]?.toUpperCase() || 'U'
            )}
          </div>
        </Link>
      </div>
    </header>
  );
}
