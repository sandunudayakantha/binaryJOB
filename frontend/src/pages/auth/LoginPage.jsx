import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext.jsx';
import { Input } from '../../components/atoms/Input.jsx';
import { Button } from '../../components/atoms/Button.jsx';
import { FormField } from '../../components/molecules/FormField.jsx';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await login(form);
      toast.success('Welcome back');
      const user = res.data.user;
      const memberships = res.data.memberships || [];
      if (user.platformRole === 'SUPER_ADMIN') {
        navigate('/platform');
      } else if (memberships.length === 1) {
        navigate(`/c/${memberships[0].company._id}`);
      } else if (memberships.length > 1) {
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

  return (
    <div>
      <div className="mb-6">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-blue-700/70">Welcome back</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-900">Sign in to your workspace</h2>
        <p className="mt-2 text-sm text-slate-600">Use your account credentials to continue.</p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <FormField label={<span className="text-slate-700">Email</span>}>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@company.com"
              required
              className="pl-11 border-white/90 bg-white/70 text-slate-900 placeholder:text-slate-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
            />
          </div>
        </FormField>

        <FormField label={<span className="text-slate-700">Password</span>}>
          <div className="relative">
            <Lock size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              required
              className="pl-11 border-white/90 bg-white/70 text-slate-900 placeholder:text-slate-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
            />
          </div>
        </FormField>

        <Button
          type="submit"
          className="w-full mt-2 py-3.5 bg-blue-600/90 hover:bg-blue-600 text-white border border-blue-300/40 shadow-[0_10px_30px_rgba(37,99,235,0.25)]"
          disabled={loading}
        >
          {loading ? 'Signing in...' : 'Sign in'}
          {!loading && <ArrowRight size={16} />}
        </Button>
      </form>
    </div>
  );
}
