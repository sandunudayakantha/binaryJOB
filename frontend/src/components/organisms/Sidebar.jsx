import { NavLink } from 'react-router-dom';
import { Building2, LayoutDashboard, Users, Shield, Workflow, FolderKanban, CheckSquare, LogOut } from 'lucide-react';
import { cn } from '../../utils/cn.js';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';

const navItem = ({ isActive }) => cn(
  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
);

export function Sidebar() {
  const { isSuperAdmin, activeCompanyId, activeCompany, permissions, logout, user } = useAuth();

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white font-bold text-sm">BJ</div>
          <div>
            <div className="text-sm font-semibold text-slate-900">BinaryJOB</div>
            <div className="text-xs text-slate-500 truncate max-w-[160px]">{isSuperAdmin ? 'Super Admin' : (activeCompany?.name || 'Select company')}</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {isSuperAdmin && (
          <>
            <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Platform</div>
            <NavLink to="/platform" end className={navItem}><LayoutDashboard size={18} /> Dashboard</NavLink>
            <NavLink to="/platform/companies" className={navItem}><Building2 size={18} /> Companies</NavLink>
          </>
        )}

        {activeCompanyId && (
          <>
            <div className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Company</div>
            <NavLink to={`/c/${activeCompanyId}`} end className={navItem}><LayoutDashboard size={18} /> Dashboard</NavLink>
            {hasPermission(permissions, ['projects:read','projects:create','projects:update']) && <NavLink to={`/c/${activeCompanyId}/projects`} className={navItem}><FolderKanban size={18} /> Projects</NavLink>}
            {hasPermission(permissions, ['members:read','members:invite','members:update']) && <NavLink to={`/c/${activeCompanyId}/members`} className={navItem}><Users size={18} /> Members</NavLink>}
            {hasPermission(permissions, ['roles:read','roles:write']) && <NavLink to={`/c/${activeCompanyId}/roles`} className={navItem}><Shield size={18} /> Roles</NavLink>}
            {hasPermission(permissions, ['workflow:read','workflow:write']) && <NavLink to={`/c/${activeCompanyId}/workflow`} className={navItem}><Workflow size={18} /> Workflow</NavLink>}
            {hasPermission(permissions, ['tasks:read','tasks:change_state']) && <NavLink to={`/c/${activeCompanyId}/my-tasks`} className={navItem}><CheckSquare size={18} /> My Tasks</NavLink>}
          </>
        )}

        {!isSuperAdmin && !activeCompanyId && (
          <div className="p-3 text-sm text-slate-500">No company assigned.</div>
        )}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <div className="mb-3 px-2">
          <div className="text-sm font-medium text-slate-900 truncate">{user?.name}</div>
          <div className="text-xs text-slate-500 truncate">{user?.email}</div>
        </div>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
          <LogOut size={18} /> Logout
        </button>
      </div>
    </aside>
  );
}
