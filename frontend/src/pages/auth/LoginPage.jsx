import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Lock, ArrowRight, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { authApi } from '../../api/auth.api.js';
import { Input } from '../../components/atoms/Input.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('login'); // login | forgot
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await login(form);
      setSignedIn(true);
      // Let the success animation play before entering the workspace.
      await new Promise((resolve) => setTimeout(resolve, 1200));
      const user = res.data.user;
      const memberships = res.data.memberships || [];
      if (user.mustChangePassword) {
        navigate('/profile');
      } else if (user.platformRole === 'SUPER_ADMIN') {
        navigate('/platform');
      } else if (memberships.length >= 1) {
        navigate(`/c/${memberships[0].company._id}`);
      } else {
        navigate('/');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const onForgot = async (e) => {
    e.preventDefault();
    setForgotLoading(true);
    try {
      const res = await authApi.forgotPassword({ email: forgotEmail });
      toast.success(res?.message || 'Password reset request sent to admin');
      setMode('login');
      setForgotEmail('');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not send reset request');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-slate-900 text-center">
        {mode === 'login' ? 'Welcome back' : 'Reset password'}
      </h2>
      <p className="mt-2 text-sm text-slate-500 text-center mb-8">
        {mode === 'login'
          ? 'Sign in to your workspace to continue.'
          : 'Enter your email. We’ll send a reset request to your administrator.'}
      </p>

      {mode === 'login' ? (
        <form onSubmit={onSubmit} className="space-y-5">
          <FormField label="Email" htmlFor="email">
            <div className="relative">
              <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input id="email" type="email" className="pl-10" placeholder="you@company.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
          </FormField>
          <FormField label="Password" htmlFor="password">
            <div className="relative">
              <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input id="password" type="password" className="pl-10" placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </div>
          </FormField>
          <div className="flex justify-end -mt-1">
            <button type="button" className="text-sm text-blue-600 hover:text-blue-700 hover:underline" onClick={() => { setMode('forgot'); setForgotEmail(form.email); }}>
              Forgot password?
            </button>
          </div>
          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'} <ArrowRight size={16} />
          </Button>
        </form>
      ) : (
        <form onSubmit={onForgot} className="space-y-5">
          <FormField label="Email" htmlFor="forgot-email">
            <div className="relative">
              <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input id="forgot-email" type="email" className="pl-10" placeholder="you@company.com" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} required />
            </div>
          </FormField>
          <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-3 text-xs text-slate-600">
            Enter the email for your account. If it exists, a reset request will be sent to the appropriate administrator.
          </div>
          <Button type="submit" className="w-full" size="lg" disabled={forgotLoading}>
            {forgotLoading ? 'Sending request...' : 'Send reset request'}
          </Button>
          <button type="button" className="w-full text-sm text-slate-600 hover:text-slate-900 inline-flex items-center justify-center gap-2" onClick={() => setMode('login')}>
            <ArrowLeft size={14} /> Back to sign in
          </button>
        </form>
      )}

      <p className="mt-8 text-center text-xs text-slate-400">
        Multi-company task management. Secure access by role.
      </p>

      {signedIn && createPortal(
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" role="status" aria-live="polite">
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-[3px]" />
          <div className="action-pop relative w-full max-w-sm rounded-3xl border border-white/70 bg-white/85 p-8 text-center shadow-[0_30px_80px_rgba(15,23,42,0.22)] backdrop-blur-2xl">
            <span className="relative mx-auto flex h-20 w-20 items-center justify-center">
              <span className="absolute inset-0 rounded-full bg-emerald-100" />
              <span className="action-ring absolute inset-0 rounded-full border border-emerald-300/70" />
              <svg
                viewBox="0 0 52 52"
                className="relative h-10 w-10 text-emerald-600"
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path className="action-check" d="M14 27l8 8 16-17" />
              </svg>
            </span>
            <h3 className="mt-5 text-lg font-semibold tracking-tight text-slate-900">Welcome back</h3>
            <p className="mt-1.5 text-sm text-slate-600">Taking you to your workspace…</p>
            <div className="mx-auto mt-5 h-1.5 w-44 overflow-hidden rounded-full bg-emerald-100">
              <div className="auth-redirect-bar rounded-full bg-emerald-500" />
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
