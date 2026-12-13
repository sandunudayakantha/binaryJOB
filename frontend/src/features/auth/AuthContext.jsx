import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '../../api/auth.api.js';
import { bootstrapSession, getAccessToken, setAccessToken, setOnUnauth } from '../../api/client.js';
import { ACTIVE_COMPANY_KEY } from '../../utils/constants.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [activeCompanyId, setActiveCompanyIdState] = useState(localStorage.getItem(ACTIVE_COMPANY_KEY) || '');
  const [bootstrapped, setBootstrapped] = useState(false);

  // Restore a session from the httpOnly refresh cookie on first load.
  useEffect(() => {
    let cancelled = false;
    bootstrapSession()
      .catch(() => false)
      .finally(() => { if (!cancelled) setBootstrapped(true); });
    return () => { cancelled = true; };
  }, []);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['me'],
    queryFn: authApi.me,
    enabled: bootstrapped && !!getAccessToken(),
    retry: false,
  });

  useEffect(() => {
    setOnUnauth(() => {
      setAccessToken(null);
      queryClient.clear();
    });
  }, [queryClient]);

  const user = data?.data?.user || null;
  const memberships = data?.data?.memberships || [];
  useEffect(() => {
    if (!activeCompanyId && memberships.length === 1) {
      const id = memberships[0].company?._id || memberships[0].company?.id;
      if (id) {
        localStorage.setItem(ACTIVE_COMPANY_KEY, id);
        setActiveCompanyIdState(id);
      }
    }
  }, [activeCompanyId, memberships]);

  const activeMembership = useMemo(() => {
    if (!activeCompanyId) return null;
    return memberships.find((m) => String(m.company?._id || m.company?.id) === String(activeCompanyId)) || null;
  }, [memberships, activeCompanyId]);

  const setActiveCompanyId = (id) => {
    if (id) localStorage.setItem(ACTIVE_COMPANY_KEY, id);
    else localStorage.removeItem(ACTIVE_COMPANY_KEY);
    setActiveCompanyIdState(id || '');
  };

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    const token = res.data.accessToken;
    setAccessToken(token);
    await refetch();
    const ms = res.data.memberships || [];
    if (ms.length === 1) {
      const id = ms[0].company?._id;
      if (id) setActiveCompanyId(id);
    }
    return res;
  };

  const logout = async () => {
    try { await authApi.logout(); } catch {}
    setAccessToken(null);
    setActiveCompanyId('');
    queryClient.clear();
  };

  const permissions = useMemo(() => {
    if (!activeMembership) return [];
    if (activeMembership.isOwner) return ['*'];
    const base = activeMembership.role?.permissions || [];
    const grants = activeMembership.permissionOverrides?.grant || [];
    const revokes = new Set(activeMembership.permissionOverrides?.revoke || []);
    return Array.from(new Set([...base, ...grants])).filter((p) => !revokes.has(p));
  }, [activeMembership]);

  const value = {
    user,
    memberships,
    activeCompanyId,
    activeMembership,
    activeCompany: activeMembership?.company || null,
    permissions,
    isSuperAdmin: user?.platformRole === 'SUPER_ADMIN',
    mustChangePassword: !!user?.mustChangePassword,
    isLoading: !bootstrapped || isLoading,
    login,
    logout,
    setActiveCompanyId,
    refetchMe: refetch,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
