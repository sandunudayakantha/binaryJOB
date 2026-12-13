import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../organisms/Sidebar.jsx';
import { Topbar } from '../organisms/Topbar.jsx';

const SIDEBAR_COLLAPSED_KEY = 'binaryjob.sidebar.collapsed';

const getInitialCollapsed = () => {
  try {
    const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    if (saved === '1') return true;
    if (saved === '0') return false;
  } catch {
    // ignore storage errors
  }
  // Start minimized on smaller screens, expanded on desktop.
  return typeof window !== 'undefined' && window.innerWidth < 1024;
};

const titleFromPath = (path) => {
  if (path.startsWith('/profile')) return 'My Profile';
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
  const [collapsed, setCollapsed] = useState(getInitialCollapsed);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [collapsed]);

  return (
    <div className="relative flex h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 left-20 h-72 w-72 rounded-full bg-white/70 blur-3xl" />
        <div className="absolute top-1/3 right-10 h-80 w-80 rounded-full bg-blue-200/40 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-sky-100/70 blur-3xl" />
      </div>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
      <div className="relative flex min-w-0 flex-1 flex-col">
        <Topbar title={titleFromPath(location.pathname)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-[1600px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
