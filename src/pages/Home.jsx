import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { money } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';

export default function Home() {
  const { user } = useAuth();
  const { t, lang } = useLang();
  const nav = useNavigate();
  const [services, setServices] = useState([]);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [flt, setFlt] = useState({ q: '', category: '', minPrice: '', maxPrice: '' });
  const [sel, setSel] = useState(null);
  const [form, setForm] = useState({ date: '', address: '', notes: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get('/services/categories').then((r) => setCats(r.data.categories)).catch(() => {}); }, []);

  useEffect(() => {
    const id = setTimeout(async () => {
      setLoading(true);
      try {
        const params = Object.fromEntries(Object.entries(flt).filter(([, v]) => v));
        setServices((await api.get('/services', { params })).data.services);
      } catch (e) { toast.error(e.message); }
      finally { setLoading(false); }
    }, 300);
    return () => clearTimeout(id);
  }, [flt]);

  const openBook = (s) => {
    if (!user) return nav('/login');
    if (user.role !== 'customer') return toast.error('Only customers can book services');
    setForm({ date: '', address: user.address || '', notes: '' });
    setSel(s);
  };

  const book = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/bookings', { service: sel._id, date: new Date(form.date).toISOString(), address: form.address, notes: form.notes });
      toast.success('Booking requested!');
      setSel(null);
      nav('/dashboard/customer');
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };

  const set = (k) => (e) => setFlt({ ...flt, [k]: e.target.value });

  return (
    <div>
      <section className="mb-6 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-500 p-6 text-white md:p-10">
        <h1 className="text-2xl font-bold md:text-4xl">{t('Find trusted services near you')}</h1>
        <p className="mt-2 text-brand-100">Plumbing, electrical, cleaning and more — from verified providers.</p>
      </section>

      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <input className="input" placeholder={t('Search services...')} value={flt.q} onChange={set('q')} />
        <select className="input" value={flt.category} onChange={set('category')}>
          <option value="">{t('All categories')}</option>
          {cats.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input className="input" type="number" min="0" placeholder={t('Min price')} value={flt.minPrice} onChange={set('minPrice')} />
        <input className="input" type="number" min="0" placeholder={t('Max price')} value={flt.maxPrice} onChange={set('maxPrice')} />
      </div>

      {loading ? <Spinner /> : services.length === 0 ? (
        <p className="py-10 text-center text-slate-500">{t('No data yet')}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <div key={s._id} className="card flex flex-col">
              <span className="mb-1 w-fit rounded bg-brand-50 px-2 py-0.5 text-xs text-brand-700">{s.category}</span>
              <h3 className="font-semibold">{lang === 'ur' && s.titleUr ? s.titleUr : s.title}</h3>
              <p className="mt-1 flex-1 text-sm text-slate-500">{s.description}</p>
              <p className="mt-2 text-sm">
                {s.provider && s.provider.user ? s.provider.user.name : ''}{' '}
                <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs text-green-700">✔ {t('Verified')}</span>
                {s.provider && s.provider.ratingCount > 0 && <span className="ms-2 text-xs">⭐ {s.provider.ratingAvg} ({s.provider.ratingCount})</span>}
              </p>
              <div className="mt-3 flex items-center justify-between">
                <b>{money(s.price)}</b>
                <button className="btn-primary btn-sm" onClick={() => openBook(s)}>{t('Book now')}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {sel && (
        <Modal title={`${t('Book now')}: ${sel.title}`} onClose={() => setSel(null)}>
          <form onSubmit={book} className="space-y-3">
            <input className="input" type="datetime-local" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <input className="input" placeholder={t('Address')} required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <textarea className="input" rows={3} placeholder={t('Notes')} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            <p className="text-sm text-slate-500">{money(sel.price)} · {sel.durationMins} min</p>
            <button className="btn-primary w-full" disabled={busy}>{busy ? '...' : t('Book now')}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
