import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';

export default function Profile() {
  const { user, setUser } = useAuth();
  const { t, setLang } = useLang();
  const [f, setF] = useState({ name: user.name || '', phone: user.phone || '', address: user.address || '', language: user.language || 'en' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.put('/auth/me', f);
      setUser(r.data.user);
      setLang(f.language);
      toast.success('Profile updated');
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-md card">
      <h1 className="mb-1 text-xl font-bold">{t('Profile')}</h1>
      <p className="mb-4 text-sm text-slate-500">{user.email} · {user.role}</p>
      <form onSubmit={submit} className="space-y-3">
        <input className="input" placeholder={t('Name')} required value={f.name} onChange={set('name')} />
        <input className="input" placeholder={t('Phone')} value={f.phone} onChange={set('phone')} />
        <input className="input" placeholder={t('Address')} value={f.address} onChange={set('address')} />
        <select className="input" value={f.language} onChange={set('language')}>
          <option value="en">English</option>
          <option value="ur">اردو</option>
        </select>
        <button className="btn-primary w-full" disabled={busy}>{t('Save')}</button>
      </form>
    </div>
  );
}
