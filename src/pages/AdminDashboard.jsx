import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { dt, money } from '../api';
import { useLang } from '../context/LangContext';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';

const STATUSES = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];
const Stat = ({ label, value }) => <div className="card"><p className="text-xs uppercase text-slate-500">{label}</p><p className="text-2xl font-bold text-brand-600">{value}</p></div>;
const Table = ({ head, children }) => (
  <div className="card overflow-x-auto p-0"><table className="w-full"><thead className="bg-slate-50"><tr>{head.map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
);

export default function AdminDashboard() {
  const { t } = useLang();
  const [tab, setTab] = useState('Overview');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [providers, setProviders] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [services, setServices] = useState([]);
  const [uq, setUq] = useState({ q: '', role: '' });
  const [bq, setBq] = useState({ q: '', status: '' });
  const [sf, setSf] = useState({ title: '', category: '', price: '', durationMins: 60, provider: '', description: '' });

  const load = useCallback(async () => {
    try {
      const [s, p, u, b, pay, sv] = await Promise.all([
        api.get('/admin/stats'), api.get('/admin/providers'),
        api.get('/admin/users', { params: Object.fromEntries(Object.entries(uq).filter(([, v]) => v)) }),
        api.get('/bookings', { params: Object.fromEntries(Object.entries(bq).filter(([, v]) => v)) }),
        api.get('/admin/payments'), api.get('/admin/services')
      ]);
      setStats(s.data.stats); setProviders(p.data.providers); setUsers(u.data.users); setBookings(b.data.bookings); setPayments(pay.data.payments); setServices(sv.data.services);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, [uq, bq]);

  useEffect(() => {
    const id = setTimeout(load, 250);
    window.addEventListener('booking-update', load);
    return () => { clearTimeout(id); window.removeEventListener('booking-update', load); };
  }, [load]);

  const act = async (fn, ok) => { try { await fn(); toast.success(ok); load(); return true; } catch (e) { toast.error(e.message); return false; } };
  const approve = (p) => act(() => api.put(`/admin/providers/${p._id}/status`, { status: 'approved' }), 'Provider approved');
  const reject = (p) => { const reason = window.prompt('Reason for rejection?'); if (reason !== null) act(() => api.put(`/admin/providers/${p._id}/status`, { status: 'rejected', reason }), 'Provider rejected'); };
  const addService = async (e) => {
    e.preventDefault();
    if (await act(() => api.post('/services', sf), 'Service created')) setSf({ title: '', category: '', price: '', durationMins: 60, provider: '', description: '' });
  };
  const exportCsv = () => {
    const rows = [['BookingID', 'Customer', 'Service', 'Status', 'Price', 'Payment', 'Date'], ...bookings.map((b) => [b.bookingId, b.customer && b.customer.name, b.service && b.service.title, b.status, b.price, b.paymentStatus, b.scheduledStart])];
    const blob = new Blob([rows.map((r) => r.map((c) => `"${String(c == null ? '' : c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'bookings-report.csv'; a.click();
  };

  if (loading) return <Spinner />;
  const tabs = ['Overview', 'Providers', 'Users', 'Bookings', 'Payments', 'Services'];
  const approvedProviders = providers.filter((p) => p.verificationStatus === 'approved');

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">{t('Admin')} {t('Dashboard')}</h1>
      <div className="mb-4 flex flex-wrap gap-2">{tabs.map((x) => <button key={x} onClick={() => setTab(x)} className={tab === x ? 'btn-primary btn-sm' : 'btn-outline btn-sm'}>{t(x)}</button>)}</div>

      {tab === 'Overview' && stats && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Total users" value={stats.totalUsers} /><Stat label="Customers" value={stats.customers} />
            <Stat label="Providers" value={stats.providers} /><Stat label="Active services" value={stats.services} />
            <Stat label="Pending providers" value={stats.pendingProviders} /><Stat label="Approved providers" value={stats.approvedProviders} />
            <Stat label="Total bookings" value={stats.totalBookings} /><Stat label="Payments" value={stats.payments} />
            <Stat label="Revenue" value={money(stats.revenue)} /><Stat label="Platform commission" value={money(stats.commission)} />
          </div>
          <div className="card mt-4">
            <h3 className="mb-2 font-semibold">Bookings by status</h3>
            <div className="flex flex-wrap gap-3">{STATUSES.map((s) => <div key={s} className="text-sm"><StatusBadge status={s} /> <b>{stats.statusCounts[s] || 0}</b></div>)}</div>
          </div>
        </>
      )}

      {tab === 'Providers' && (
        <Table head={[t('Name'), t('Email'), 'City', 'Docs', t('Status'), t('Actions')]}>
          {providers.length === 0 && <tr><td className="td text-center text-slate-400" colSpan={6}>{t('No data yet')}</td></tr>}
          {providers.map((p) => (
            <tr key={p._id} className="border-t">
              <td className="td">{p.user && p.user.name}</td><td className="td">{p.user && p.user.email}</td><td className="td">{p.city}</td>
              <td className="td">{p.documents.map((d) => <a key={d._id} className="me-2 text-brand-600 underline" href={d.url} target="_blank" rel="noreferrer">{d.type}</a>)}</td>
              <td className="td"><StatusBadge status={p.verificationStatus} /></td>
              <td className="td space-x-1 whitespace-nowrap">
                {p.verificationStatus !== 'approved' && <button className="btn-primary btn-sm" onClick={() => approve(p)}>{t('Approve')}</button>}
                {p.verificationStatus !== 'rejected' && <button className="btn-danger btn-sm" onClick={() => reject(p)}>{t('Reject')}</button>}
              </td>
            </tr>
          ))}
        </Table>
      )}

      {tab === 'Users' && (
        <>
          <div className="mb-3 flex gap-2">
            <input className="input" placeholder="Search name/email" value={uq.q} onChange={(e) => setUq({ ...uq, q: e.target.value })} />
            <select className="input max-w-[10rem]" value={uq.role} onChange={(e) => setUq({ ...uq, role: e.target.value })}><option value="">All roles</option><option value="customer">Customer</option><option value="provider">Provider</option><option value="admin">Admin</option></select>
          </div>
          <Table head={[t('Name'), t('Email'), 'Role', t('Status'), t('Actions')]}>
            {users.map((u) => (
              <tr key={u._id} className="border-t"><td className="td">{u.name}</td><td className="td">{u.email}</td><td className="td">{u.role}</td>
                <td className="td"><StatusBadge status={u.isActive ? 'approved' : 'rejected'} /></td>
                <td className="td"><button className="btn-outline btn-sm" onClick={() => act(() => api.put(`/admin/users/${u._id}/toggle`), 'User updated')}>{u.isActive ? 'Deactivate' : 'Activate'}</button></td></tr>
            ))}
          </Table>
        </>
      )}

      {tab === 'Bookings' && (
        <>
          <div className="mb-3 flex gap-2">
            <input className="input" placeholder="Search booking ID" value={bq.q} onChange={(e) => setBq({ ...bq, q: e.target.value })} />
            <select className="input max-w-[10rem]" value={bq.status} onChange={(e) => setBq({ ...bq, status: e.target.value })}><option value="">All status</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
            <button className="btn-outline whitespace-nowrap" onClick={exportCsv}>CSV</button>
          </div>
          <Table head={['ID', t('Customer'), t('Provider'), 'Service', t('Date'), t('Price'), t('Status')]}>
            {bookings.length === 0 && <tr><td className="td text-center text-slate-400" colSpan={7}>{t('No data yet')}</td></tr>}
            {bookings.map((b) => (
              <tr key={b._id} className="border-t"><td className="td font-mono text-xs">{b.bookingId}</td><td className="td">{b.customer && b.customer.name}</td>
                <td className="td">{b.provider && b.provider.user && b.provider.user.name}</td><td className="td">{b.service && b.service.title}</td>
                <td className="td">{dt(b.scheduledStart)}</td><td className="td">{money(b.price)}</td><td className="td"><StatusBadge status={b.status} /> <StatusBadge status={b.paymentStatus} /></td></tr>
            ))}
          </Table>
        </>
      )}

      {tab === 'Payments' && (
        <Table head={['Receipt', 'Booking', t('Customer'), t('Price'), 'Commission', 'Provider earning', t('Date')]}>
          {payments.length === 0 && <tr><td className="td text-center text-slate-400" colSpan={7}>{t('No data yet')}</td></tr>}
          {payments.map((p) => (
            <tr key={p._id} className="border-t"><td className="td font-mono text-xs">{p.receiptNo}</td><td className="td">{p.booking && p.booking.bookingId}</td><td className="td">{p.customer && p.customer.name}</td>
              <td className="td">{money(p.amount)}</td><td className="td">{money(p.commission)}</td><td className="td">{money(p.providerEarning)}</td><td className="td">{dt(p.createdAt)}</td></tr>
          ))}
        </Table>
      )}

      {tab === 'Services' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <form onSubmit={addService} className="card space-y-2">
            <h3 className="font-semibold">Add service</h3>
            <input className="input" placeholder="Title" required value={sf.title} onChange={(e) => setSf({ ...sf, title: e.target.value })} />
            <input className="input" placeholder="Category" required value={sf.category} onChange={(e) => setSf({ ...sf, category: e.target.value })} />
            <input className="input" type="number" min="0" placeholder={t('Price')} required value={sf.price} onChange={(e) => setSf({ ...sf, price: e.target.value })} />
            <select className="input" required value={sf.provider} onChange={(e) => setSf({ ...sf, provider: e.target.value })}>
              <option value="">Select approved provider</option>
              {approvedProviders.map((p) => <option key={p._id} value={p._id}>{p.user && p.user.name}</option>)}
            </select>
            <textarea className="input" rows={2} placeholder="Description" value={sf.description} onChange={(e) => setSf({ ...sf, description: e.target.value })} />
            <button className="btn-primary">{t('Save')}</button>
          </form>
          <div className="lg:col-span-2">
            <Table head={['Title', 'Category', t('Price'), t('Provider'), t('Status'), '']}>
              {services.map((s) => (
                <tr key={s._id} className="border-t"><td className="td">{s.title}</td><td className="td">{s.category}</td><td className="td">{money(s.price)}</td>
                  <td className="td">{s.provider && s.provider.user && s.provider.user.name}</td><td className="td"><StatusBadge status={s.isActive ? 'approved' : 'rejected'} /></td>
                  <td className="td">{s.isActive && <button className="btn-danger btn-sm" onClick={() => act(() => api.delete(`/services/${s._id}`), 'Service removed')}>×</button>}</td></tr>
              ))}
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}
