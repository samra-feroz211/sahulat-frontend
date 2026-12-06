import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';

export default function Login() {
  const { login } = useAuth();
  const { t } = useLang();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await login(f.email, f.password); toast.success('Welcome back!'); nav('/dashboard'); }
    catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-sm card">
      <h1 className="mb-4 text-xl font-bold">{t('Login')}</h1>
      <form onSubmit={submit} className="space-y-3">
        <input className="input" type="email" placeholder={t('Email')} required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input className="input" type="password" placeholder={t('Password')} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? '...' : t('Login')}</button>
      </form>
      <p className="mt-3 text-sm text-slate-500">No account? <Link className="text-brand-600" to="/signup">{t('Signup')}</Link></p>
    </div>
  );
}
