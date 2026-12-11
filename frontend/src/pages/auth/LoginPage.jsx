import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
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
      <h2 className="text-xl font-semibold text-slate-900">Sign in</h2>
      <p className="mt-1 text-sm text-slate-500">Use your account credentials to continue.</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <FormField label="Email">
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@company.com" required />
        </FormField>
        <FormField label="Password">
          <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" required />
        </FormField>
        <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</Button>
      </form>
    </div>
  );
}
