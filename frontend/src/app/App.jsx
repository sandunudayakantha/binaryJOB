import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from '../features/auth/AuthContext.jsx';
import { AuthLayout } from '../components/templates/AuthLayout.jsx';
import { AppLayout } from '../components/templates/AppLayout.jsx';
import { LoginPage } from '../pages/auth/LoginPage.jsx';
import { PlatformDashboard } from '../pages/platform/PlatformDashboard.jsx';
import { CompaniesPage } from '../pages/platform/CompaniesPage.jsx';
import { CompanyDashboard } from '../pages/company/CompanyDashboard.jsx';
import { MembersPage } from '../pages/company/MembersPage.jsx';
import { RolesPage } from '../pages/company/RolesPage.jsx';
import { WorkflowPage } from '../pages/company/WorkflowPage.jsx';
import { ProjectsPage } from '../pages/company/ProjectsPage.jsx';
import { ProjectDetailPage } from '../pages/projects/ProjectDetailPage.jsx';
import { BulkCreateTasksPage } from '../pages/projects/BulkCreateTasksPage.jsx';
import { MyTasksPage } from '../pages/projects/MyTasksPage.jsx';
import { ProfilePage } from '../pages/profile/ProfilePage.jsx';
import { AppShellSkeleton } from '../components/molecules/Skeletons.jsx';
import { ActionProgressModal } from '../features/actionProgress/ActionProgressModal.jsx';

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
});

function Protected({ children }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <AppShellSkeleton />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

// Accounts that were seeded or reset with an admin-chosen password must replace
// it before they can use the workspace.
function PasswordChangeGate({ children }) {
  const { mustChangePassword } = useAuth();
  const location = useLocation();
  if (mustChangePassword && location.pathname !== '/profile') {
    return <Navigate to="/profile" replace />;
  }
  return children;
}

function SuperAdminOnly({ children }) {
  const { isSuperAdmin, isLoading } = useAuth();
  if (isLoading) return <AppShellSkeleton />;
  if (!isSuperAdmin) return <Navigate to="/" replace />;
  return children;
}

function HomeRedirect() {
  const { user, isSuperAdmin, memberships, activeCompanyId, isLoading } = useAuth();
  if (isLoading) return <AppShellSkeleton />;
  if (!user) return <Navigate to="/login" replace />;
  if (isSuperAdmin) return <Navigate to="/platform" replace />;
  const id = activeCompanyId || memberships[0]?.company?._id;
  if (id) return <Navigate to={`/c/${id}`} replace />;
  return <div className="p-8 text-slate-600">No company membership found. Contact your administrator.</div>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
            </Route>

            <Route element={<Protected><PasswordChangeGate><AppLayout /></PasswordChangeGate></Protected>}>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/profile" element={<ProfilePage />} />

              <Route path="/platform" element={<SuperAdminOnly><PlatformDashboard /></SuperAdminOnly>} />
              <Route path="/platform/companies" element={<SuperAdminOnly><CompaniesPage /></SuperAdminOnly>} />

              <Route path="/c/:companyId" element={<CompanyDashboard />} />
              <Route path="/c/:companyId/members" element={<MembersPage />} />
              <Route path="/c/:companyId/roles" element={<RolesPage />} />
              <Route path="/c/:companyId/workflow" element={<WorkflowPage />} />
              <Route path="/c/:companyId/projects" element={<ProjectsPage />} />
              <Route path="/c/:companyId/projects/:projectId" element={<ProjectDetailPage />} />
              <Route path="/c/:companyId/projects/:projectId/bulk-create" element={<BulkCreateTasksPage />} />
              <Route path="/c/:companyId/my-tasks" element={<MyTasksPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <ActionProgressModal />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3200,
            style: {
              borderRadius: '16px',
              background: 'rgba(255, 255, 255, 0.62)',
              color: '#0f172a',
              border: '1px solid rgba(255, 255, 255, 0.8)',
              backdropFilter: 'blur(14px)',
              WebkitBackdropFilter: 'blur(14px)',
              boxShadow: '0 12px 30px rgba(15, 23, 42, 0.10)',
              padding: '12px 14px',
              fontSize: '14px',
            },
            success: {
              iconTheme: { primary: '#16a34a', secondary: '#ecfdf5' },
              style: {
                background: 'rgba(236, 253, 245, 0.72)',
                border: '1px solid rgba(167, 243, 208, 0.85)',
                color: '#166534',
              },
            },
            error: {
              iconTheme: { primary: '#dc2626', secondary: '#fef2f2' },
              style: {
                background: 'rgba(254, 242, 242, 0.78)',
                border: '1px solid rgba(254, 202, 202, 0.9)',
                color: '#991b1b',
              },
            },
          }}
        />      </AuthProvider>
    </QueryClientProvider>
  );
}
