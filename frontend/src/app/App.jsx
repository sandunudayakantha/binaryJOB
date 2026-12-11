import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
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
import { MyTasksPage } from '../pages/projects/MyTasksPage.jsx';
import { LoadingScreen } from '../components/molecules/LoadingScreen.jsx';

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
});

function Protected({ children }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function SuperAdminOnly({ children }) {
  const { isSuperAdmin, isLoading } = useAuth();
  if (isLoading) return <LoadingScreen />;
  if (!isSuperAdmin) return <Navigate to="/" replace />;
  return children;
}

function HomeRedirect() {
  const { user, isSuperAdmin, memberships, activeCompanyId, isLoading } = useAuth();
  if (isLoading) return <LoadingScreen />;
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

            <Route element={<Protected><AppLayout /></Protected>}>
              <Route path="/" element={<HomeRedirect />} />

              <Route path="/platform" element={<SuperAdminOnly><PlatformDashboard /></SuperAdminOnly>} />
              <Route path="/platform/companies" element={<SuperAdminOnly><CompaniesPage /></SuperAdminOnly>} />

              <Route path="/c/:companyId" element={<CompanyDashboard />} />
              <Route path="/c/:companyId/members" element={<MembersPage />} />
              <Route path="/c/:companyId/roles" element={<RolesPage />} />
              <Route path="/c/:companyId/workflow" element={<WorkflowPage />} />
              <Route path="/c/:companyId/projects" element={<ProjectsPage />} />
              <Route path="/c/:companyId/projects/:projectId" element={<ProjectDetailPage />} />
              <Route path="/c/:companyId/my-tasks" element={<MyTasksPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
