import { NavLink } from 'react-router-dom';
import {
  Building2,
  LayoutDashboard,
  Users,
  Shield,
  Workflow,
  FolderKanban,
  CheckSquare,
  LogOut,
  User,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { cn } from '../../utils/cn.js';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { hasPermission } from '../../utils/permissions.js';
import { BrandLogo } from '../atoms/BrandLogo.jsx';

const navItem = ({ isActive }, collapsed) => cn(
  'flex items-center rounded-2xl text-sm font-medium border transition-all',
  collapsed ? 'mx-auto h-11 w-11 justify-center px-0 py-0' : 'gap-3 px-3.5 py-2.5',
  isActive
    ? 'bg-white/25 text-blue-700 shadow-[0_8px_20px_rgba(59,130,246,0.06)] border-white/35'
    : 'text-slate-600 hover:bg-white/15 hover:text-slate-900 border-transparent'
);

function NavItem({ item, collapsed }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      title={collapsed ? item.label : undefined}
      aria-label={item.label}
      className={(state) => navItem(state, collapsed)}
    >
      <Icon size={18} className="shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </NavLink>
  );
}

function Group({ title, items, collapsed }) {
  if (!items.length) return null;

  if (collapsed) {
    return (
      <div className="space-y-1.5">
        <div className="mx-auto my-1.5 h-px w-8 bg-white/30" />
        {items.map((item) => (
          <NavItem key={item.to} item={item} collapsed />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        {title}
      </div>
      {items.map((item) => (
        <NavItem key={item.to} item={item} collapsed={false} />
      ))}
    </div>
  );
}

export function Sidebar({ collapsed = false, onToggle }) {
  const { isSuperAdmin, activeCompanyId, activeCompany, permissions, logout, user } = useAuth();

  const platformItems = isSuperAdmin
    ? [
        { to: '/platform', end: true, label: 'Dashboard', icon: LayoutDashboard },
        { to: '/platform/companies', label: 'Companies', icon: Building2 },
      ]
    : [];

  const companyItems = activeCompanyId
    ? [
        { to: `/c/${activeCompanyId}`, end: true, label: 'Dashboard', icon: LayoutDashboard },
        ...(hasPermission(permissions, ['projects:read', 'projects:create', 'projects:update'])
          ? [{ to: `/c/${activeCompanyId}/projects`, label: 'Projects', icon: FolderKanban }]
          : []),
        ...(hasPermission(permissions, ['members:read', 'members:invite', 'members:update'])
          ? [{ to: `/c/${activeCompanyId}/members`, label: 'Members', icon: Users }]
          : []),
        ...(hasPermission(permissions, ['roles:read', 'roles:write'])
          ? [{ to: `/c/${activeCompanyId}/roles`, label: 'Roles', icon: Shield }]
          : []),
        ...(hasPermission(permissions, ['workflow:read', 'workflow:write'])
          ? [{ to: `/c/${activeCompanyId}/workflow`, label: 'Workflow', icon: Workflow }]
          : []),
        ...(hasPermission(permissions, ['tasks:read', 'tasks:change_state'])
          ? [{ to: `/c/${activeCompanyId}/my-tasks`, label: 'My Tasks', icon: CheckSquare }]
          : []),
      ]
    : [];

  const accountItems = [{ to: '/profile', label: 'My Profile', icon: User }];

  return (
    <aside
      className={cn(
        'relative m-3 mr-0 flex h-[calc(100vh-1.5rem)] shrink-0 flex-col rounded-[28px] border border-white/25 bg-white/[0.07] shadow-[0_12px_40px_rgba(59,130,246,0.02)] backdrop-blur-2xl transition-[width] duration-300 ease-out',
        collapsed ? 'w-20' : 'w-72'
      )}
    >
      <div
        className={cn(
          'flex items-center border-b border-white/30',
          collapsed ? 'justify-center px-2 py-4' : 'gap-3 px-5 py-5'
        )}
      >
        <BrandLogo className="h-11 w-11 shrink-0 rounded-2xl shadow-[0_10px_25px_rgba(37,99,235,0.18)]" />
        {!collapsed && (
          <>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900">BinaryJOB</div>
              <div className="truncate text-xs text-slate-500">
                {isSuperAdmin ? 'Super Admin' : (activeCompany?.name || 'Select company')}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggle}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/40 bg-white/30 text-slate-600 transition hover:bg-white/70 hover:text-slate-900"
              aria-label="Collapse sidebar"
              aria-expanded="true"
              title="Collapse sidebar"
            >
              <PanelLeftClose size={16} />
            </button>
          </>
        )}
      </div>

      {collapsed && (
        <button
          type="button"
          onClick={onToggle}
          className="mx-auto mt-3 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/40 bg-white/30 text-slate-600 transition hover:bg-white/70 hover:text-slate-900"
          aria-label="Expand sidebar"
          aria-expanded="false"
          title="Expand sidebar"
        >
          <PanelLeftOpen size={16} />
        </button>
      )}

      <nav className={cn('flex-1 overflow-y-auto', collapsed ? 'space-y-2 p-2 pt-3' : 'space-y-1.5 p-3')}>
        <Group title="Platform" items={platformItems} collapsed={collapsed} />
        <Group title="Company" items={companyItems} collapsed={collapsed} />
        <Group title="Account" items={accountItems} collapsed={collapsed} />

        {!isSuperAdmin && !activeCompanyId && (
          <div className={cn('text-sm text-slate-500', collapsed ? 'px-1 py-2 text-center text-[10px]' : 'p-3')}>
            {collapsed ? '—' : 'No company assigned.'}
          </div>
        )}
      </nav>

      <div className={cn('border-t border-white/30', collapsed ? 'p-2' : 'p-3')}>
        {!collapsed && (
          <div className="mb-3 rounded-2xl border border-white/25 bg-white/10 px-3 py-3">
            <div className="truncate text-sm font-medium text-slate-900">{user?.name}</div>
            <div className="truncate text-xs text-slate-500">{user?.email}</div>
          </div>
        )}
        <button
          onClick={logout}
          title="Logout"
          aria-label="Logout"
          className={cn(
            'flex items-center rounded-2xl text-sm font-medium text-slate-600 transition border border-transparent hover:bg-white/25 hover:border-white/40',
            collapsed ? 'mx-auto h-10 w-10 justify-center' : 'w-full gap-3 px-3.5 py-2.5'
          )}
        >
          <LogOut size={18} className="shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
