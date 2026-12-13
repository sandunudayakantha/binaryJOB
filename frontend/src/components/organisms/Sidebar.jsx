import { NavLink } from 'react-router-dom';
import { Building2, LayoutDashboard, Users, Shield, Workflow, FolderKanban, CheckSquare, LogOut, User } from 'lucide-react';
import { cn } from '../../utils/cn.js';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';

const navItem = ({ isActive }) => cn(
  'flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all',
  isActive
    ? 'bg-white/25 text-blue-700 shadow-[0_8px_20px_rgba(59,130,246,0.06)] border border-white/35'
    : 'text-slate-600 hover:bg-white/15 hover:text-slate-900 border border-transparent'
);

export function Sidebar() {
  const { isSuperAdmin, activeCompanyId, activeCompany, permissions, logout, user } = useAuth();

  return (
    <aside className="relative m-3 mr-0 flex h-[calc(100vh-1.5rem)] w-72 flex-col rounded-[28px] border border-white/25 bg-white/[0.07] shadow-[0_12px_40px_rgba(59,130,246,0.02)] backdrop-blur-2xl">
      <div className="border-b border-white/30 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600/90 text-white font-bold text-sm shadow-[0_10px_25px_rgba(37,99,235,0.25)]">BJ</div>
          <div>
            <div className="text-sm font-semibold text-slate-900">BinaryJOB</div>
            <div className="text-xs text-slate-500 truncate max-w-[170px]">{isSuperAdmin ? 'Super Admin' : (activeCompany?.name || 'Select company')}</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto p-3">
        {isSuperAdmin && (
          <>
            <div className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Platform</div>
            <NavLink to="/platform" end className={navItem}><LayoutDashboard size={18} /> Dashboard</NavLink>
            <NavLink to="/platform/companies" className={navItem}><Building2 size={18} /> Companies</NavLink>
          </>
        )}

        {activeCompanyId && (
          <>
            <div className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Company</div>
            <NavLink to={`/c/${activeCompanyId}`} end className={navItem}><LayoutDashboard size={18} /> Dashboard</NavLink>
            {hasPermission(permissions, ['projects:read','projects:create','projects:update']) && <NavLink to={`/c/${activeCompanyId}/projects`} className={navItem}><FolderKanban size={18} /> Projects</NavLink>}
            {hasPermission(permissions, ['members:read','members:invite','members:update']) && <NavLink to={`/c/${activeCompanyId}/members`} className={navItem}><Users size={18} /> Members</NavLink>}
            {hasPermission(permissions, ['roles:read','roles:write']) && <NavLink to={`/c/${activeCompanyId}/roles`} className={navItem}><Shield size={18} /> Roles</NavLink>}
            {hasPermission(permissions, ['workflow:read','workflow:write']) && <NavLink to={`/c/${activeCompanyId}/workflow`} className={navItem}><Workflow size={18} /> Workflow</NavLink>}
            {hasPermission(permissions, ['tasks:read','tasks:change_state']) && <NavLink to={`/c/${activeCompanyId}/my-tasks`} className={navItem}><CheckSquare size={18} /> My Tasks</NavLink>}
          </>
        )}

        <div className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Account</div>
        <NavLink to="/profile" className={navItem}><User size={18} /> My Profile</NavLink>

        {!isSuperAdmin && !activeCompanyId && (
          <div className="p-3 text-sm text-slate-500">No company assigned.</div>
        )}
      </nav>

      <div className="border-t border-white/30 p-3">
        <div className="mb-3 rounded-2xl bg-white/10 px-3 py-3 border border-white/25">
          <div className="text-sm font-medium text-slate-900 truncate">{user?.name}</div>
          <div className="text-xs text-slate-500 truncate">{user?.email}</div>
        </div>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium text-slate-600 hover:bg-white/25 border border-transparent hover:border-white/40 transition">
          <LogOut size={18} /> Logout
        </button>
      </div>
    </aside>
  );
}
