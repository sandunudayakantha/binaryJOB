import { useAuth } from '../../features/auth/AuthContext.jsx';
import { Select } from '../atoms/Select.jsx';

export function Topbar({ title }) {
  const { user, isSuperAdmin, memberships, activeCompanyId, setActiveCompanyId } = useAuth();
  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">{title || 'Dashboard'}</h2>
      </div>
      <div className="flex items-center gap-4">
        {!isSuperAdmin && memberships.length > 0 && (
          <div className="w-56">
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
          <div className="text-right">
            <div className="text-sm font-medium text-slate-900">{user?.name}</div>
            <div className="text-xs text-slate-500">{isSuperAdmin ? 'Super Admin' : 'Company User'}</div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-brand-700 font-semibold text-sm">
            {(user?.name || 'U').slice(0, 1).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  );
}
