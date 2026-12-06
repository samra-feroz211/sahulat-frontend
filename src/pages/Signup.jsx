import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';

export default function Signup() {
  const { register } = useAuth();
  const { t } = useLang();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', role: 'customer', inviteCode: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...f };
      if (f.role !== 'admin') delete payload.inviteCode;
      await register(payload);
      toast.success('Account created!');
      nav('/dashboard');
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-sm card">
      <h1 className="mb-4 text-xl font-bold">{t('Signup')}</h1>
      <form onSubmit={submit} className="space-y-3">
        <input className="input" placeholder={t('Name')} required value={f.name} onChange={set('name')} />
        <input className="input" type="email" placeholder={t('Email')} required value={f.email} onChange={set('email')} />
        <input className="input" placeholder={t('Phone')} value={f.phone} onChange={set('phone')} />
        <input className="input" type="password" minLength={6} placeholder={t('Password') + ' (min 6)'} required value={f.password} onChange={set('password')} />
        <select className="input" value={f.role} onChange={set('role')}>
          <option value="customer">{t('Customer')}</option>
          <option value="provider">{t('Provider')}</option>
          <option value="admin">{t('Admin')}</option>
        </select>
        {f.role === 'admin' && <input className="input" placeholder="Admin invite code" required value={f.inviteCode} onChange={set('inviteCode')} />}
        <button className="btn-primary w-full" disabled={busy}>{busy ? '...' : t('Signup')}</button>
      </form>
      <p className="mt-3 text-sm text-slate-500">Already registered? <Link className="text-brand-600" to="/login">{t('Login')}</Link></p>
    </div>
  );
}
