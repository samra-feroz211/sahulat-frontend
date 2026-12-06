import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { dt, money } from '../api';
import { useLang } from '../context/LangContext';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';

const NEXT = { Accepted: 'On the way', 'On the way': 'In Progress', 'In Progress': 'Completed' };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ProviderDashboard() {
  const { t } = useLang();
  const [tab, setTab] = useState('Bookings');
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [provider, setProvider] = useState(null);
  const [avail, setAvail] = useState([]);
  const [wallet, setWallet] = useState(null);
  const [pf, setPf] = useState({ bio: '', city: '', experienceYears: 0, skills: '' });
  const [sf, setSf] = useState({ title: '', category: '', price: '', durationMins: 60, description: '' });
  const [af, setAf] = useState({ dayOfWeek: 1, startTime: '09:00', endTime: '17:00' });
  const [file, setFile] = useState(null);
  const [docType, setDocType] = useState('CNIC');

  const load = useCallback(async () => {
    try {
      const [b, s, p, a, w] = await Promise.all([api.get('/bookings'), api.get('/services/mine'), api.get('/providers/me'), api.get('/providers/me/availability'), api.get('/wallet')]);
      setBookings(b.data.bookings); setServices(s.data.services); setProvider(p.data.provider); setAvail(a.data.availability); setWallet(w.data.wallet);
      const pr = p.data.provider;
      setPf((cur) => (cur.loaded ? cur : { loaded: true, bio: pr.bio || '', city: pr.city || '', experienceYears: pr.experienceYears || 0, skills: (pr.skills || []).join(', ') }));
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener('booking-update', load);
    return () => window.removeEventListener('booking-update', load);
  }, [load]);

  const act = async (fn, ok) => { try { await fn(); if (ok) toast.success(ok); await load(); return true; } catch (e) { toast.error(e.message); return false; } };
  const setStatus = (b, status) => act(() => api.put(`/bookings/${b._id}/status`, { status }), `Booking ${status}`);
  const saveProfile = (e) => { e.preventDefault(); act(() => api.put('/providers/me', { bio: pf.bio, city: pf.city, experienceYears: pf.experienceYears, skills: pf.skills }), 'Profile saved'); };
  const upload = (e) => {
    e.preventDefault();
    if (!file) return toast.error('Choose a file first');
    const fd = new FormData();
    fd.append('document', file); fd.append('docType', docType);
    act(() => api.post('/providers/me/documents', fd), 'Document uploaded').then(() => setFile(null));
  };
  const addService = async (e) => {
    e.preventDefault();
    if (await act(() => api.post('/services', sf), 'Service added')) setSf({ title: '', category: '', price: '', durationMins: 60, description: '' });
  };
  const addAvail = (e) => { e.preventDefault(); act(() => api.post('/providers/me/availability', af), 'Availability added'); };

  if (loading) return <Spinner />;
  const approved = provider && provider.verificationStatus === 'approved';
  const tabs = ['Bookings', 'Services', 'Verification', 'Availability', 'Earnings'];

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">{t('Provider')} {t('Dashboard')}</h1>
      {provider && <p className="mb-4 text-sm">{t('Verification')}: <StatusBadge status={provider.verificationStatus} />{provider.rejectionReason && <span className="ms-2 text-red-600">{provider.rejectionReason}</span>}</p>}
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((x) => <button key={x} onClick={() => setTab(x)} className={tab === x ? 'btn-primary btn-sm' : 'btn-outline btn-sm'}>{t(x)}</button>)}
      </div>

      {tab === 'Bookings' && (
        <div className="card overflow-x-auto p-0">
          <table className="w-full">
            <thead className="bg-slate-50"><tr><th className="th">ID</th><th className="th">{t('Customer')}</th><th className="th">Service</th><th className="th">{t('Date')}</th><th className="th">{t('Address')}</th><th className="th">{t('Status')}</th><th className="th">{t('Actions')}</th></tr></thead>
            <tbody>
              {bookings.length === 0 && <tr><td className="td text-center text-slate-400" colSpan={7}>{t('No data yet')}</td></tr>}
              {bookings.map((b) => (
                <tr key={b._id} className="border-t">
                  <td className="td font-mono text-xs">{b.bookingId}</td>
                  <td className="td">{b.customer && b.customer.name}<br /><span className="text-xs text-slate-400">{b.customer && b.customer.phone}</span></td>
                  <td className="td">{b.service && b.service.title}</td>
                  <td className="td">{dt(b.scheduledStart)}</td>
                  <td className="td">{b.address}</td>
                  <td className="td"><StatusBadge status={b.status} /> <StatusBadge status={b.paymentStatus} /></td>
                  <td className="td space-x-1 whitespace-nowrap">
                    {b.status === 'Requested' && <><button className="btn-primary btn-sm" onClick={() => setStatus(b, 'Accepted')}>{t('Approve')}</button><button className="btn-danger btn-sm" onClick={() => setStatus(b, 'Cancelled')}>{t('Reject')}</button></>}
                    {NEXT[b.status] && <button className="btn-primary btn-sm" onClick={() => setStatus(b, NEXT[b.status])}>→ {NEXT[b.status]}</button>}
                    {b.status === 'Accepted' && <button className="btn-danger btn-sm" onClick={() => setStatus(b, 'Cancelled')}>{t('Cancel')}</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'Services' && (
        <div className="grid gap-4 md:grid-cols-2">
          <form onSubmit={addService} className="card space-y-2">
            <h3 className="font-semibold">Add service</h3>
            {!approved && <p className="rounded bg-amber-50 p-2 text-sm text-amber-800">You can add services after admin approves your profile.</p>}
            <input className="input" placeholder="Title" required value={sf.title} onChange={(e) => setSf({ ...sf, title: e.target.value })} />
            <input className="input" placeholder="Category (e.g. Plumbing)" required value={sf.category} onChange={(e) => setSf({ ...sf, category: e.target.value })} />
            <input className="input" type="number" min="0" placeholder={t('Price')} required value={sf.price} onChange={(e) => setSf({ ...sf, price: e.target.value })} />
            <input className="input" type="number" min="15" placeholder="Duration (mins)" value={sf.durationMins} onChange={(e) => setSf({ ...sf, durationMins: e.target.value })} />
            <textarea className="input" rows={2} placeholder="Description" value={sf.description} onChange={(e) => setSf({ ...sf, description: e.target.value })} />
            <button className="btn-primary" disabled={!approved}>{t('Save')}</button>
          </form>
          <div className="card">
            <h3 className="mb-2 font-semibold">{t('Services')}</h3>
            {services.length === 0 && <p className="text-sm text-slate-400">{t('No data yet')}</p>}
            {services.map((s) => (
              <div key={s._id} className="flex items-center justify-between border-t py-2 text-sm">
                <span>{s.title} · {money(s.price)} {!s.isActive && <StatusBadge status="Cancelled" />}</span>
                {s.isActive && <button className="btn-danger btn-sm" onClick={() => act(() => api.delete(`/services/${s._id}`), 'Service removed')}>×</button>}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'Verification' && provider && (
        <div className="grid gap-4 md:grid-cols-2">
          <form onSubmit={saveProfile} className="card space-y-2">
            <h3 className="font-semibold">{t('Profile')}</h3>
            <textarea className="input" rows={3} placeholder="Bio" value={pf.bio} onChange={(e) => setPf({ ...pf, bio: e.target.value })} />
            <input className="input" placeholder="City" value={pf.city} onChange={(e) => setPf({ ...pf, city: e.target.value })} />
            <input className="input" type="number" min="0" placeholder="Years of experience" value={pf.experienceYears} onChange={(e) => setPf({ ...pf, experienceYears: e.target.value })} />
            <input className="input" placeholder="Skills (comma separated)" value={pf.skills} onChange={(e) => setPf({ ...pf, skills: e.target.value })} />
            <button className="btn-primary">{t('Save')}</button>
          </form>
          <div className="card">
            <h3 className="mb-2 font-semibold">Verification documents</h3>
            <form onSubmit={upload} className="space-y-2">
              <select className="input" value={docType} onChange={(e) => setDocType(e.target.value)}><option>CNIC</option><option>Certificate</option><option>Other</option></select>
              <input className="input" type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files[0])} />
              <button className="btn-primary">Upload</button>
            </form>
            {provider.documents.map((d) => <div key={d._id} className="border-t py-2 text-sm"><a className="text-brand-600 underline" href={d.url} target="_blank" rel="noreferrer">{d.type}</a> · {dt(d.uploadedAt)}</div>)}
          </div>
        </div>
      )}

      {tab === 'Availability' && (
        <div className="grid gap-4 md:grid-cols-2">
          <form onSubmit={addAvail} className="card space-y-2">
            <h3 className="font-semibold">{t('Availability')}</h3>
            <select className="input" value={af.dayOfWeek} onChange={(e) => setAf({ ...af, dayOfWeek: Number(e.target.value) })}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
            <div className="flex gap-2"><input className="input" type="time" value={af.startTime} onChange={(e) => setAf({ ...af, startTime: e.target.value })} /><input className="input" type="time" value={af.endTime} onChange={(e) => setAf({ ...af, endTime: e.target.value })} /></div>
            <button className="btn-primary">{t('Save')}</button>
          </form>
          <div className="card">
            {avail.length === 0 && <p className="text-sm text-slate-400">{t('No data yet')}</p>}
            {avail.map((a) => (
              <div key={a._id} className="flex items-center justify-between border-t py-2 text-sm">
                <span>{DAYS[a.dayOfWeek]} {a.startTime}–{a.endTime}</span>
                <button className="btn-danger btn-sm" onClick={() => act(() => api.delete(`/providers/me/availability/${a._id}`), 'Removed')}>×</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'Earnings' && wallet && (
        <div className="card">
          <p className="text-sm text-slate-500">{t('Earnings')}</p>
          <p className="text-3xl font-bold text-brand-600">{money(wallet.balance)}</p>
          <div className="mt-3">
            {wallet.transactions.length === 0 && <p className="text-sm text-slate-400">{t('No data yet')}</p>}
            {[...wallet.transactions].reverse().map((x) => <div key={x._id} className="flex justify-between border-t py-2 text-sm"><span>{x.description}<br /><span className="text-xs text-slate-400">{dt(x.createdAt)}</span></span><b className="text-green-600">+{money(x.amount)}</b></div>)}
          </div>
        </div>
      )}
    </div>
  );
}
