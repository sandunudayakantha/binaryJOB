import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../organisms/Sidebar.jsx';
import { Topbar } from '../organisms/Topbar.jsx';

const titleFromPath = (path) => {
  if (path.startsWith('/platform/companies')) return 'Companies';
  if (path.startsWith('/platform')) return 'Platform Dashboard';
  if (path.includes('/projects')) return 'Projects';
  if (path.includes('/members')) return 'Members';
  if (path.includes('/roles')) return 'Roles';
  if (path.includes('/workflow')) return 'Workflow';
  if (path.includes('/my-tasks')) return 'My Tasks';
  return 'Dashboard';
};

export function AppLayout() {
  const location = useLocation();
  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={titleFromPath(location.pathname)} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
