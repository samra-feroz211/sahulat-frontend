import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { dt, money } from '../api';
import { useLang } from '../context/LangContext';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';

export default function CustomerDashboard() {
  const { t } = useLang();
  const [tab, setTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [wallet, setWallet] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hist, setHist] = useState(null);
  const [rev, setRev] = useState(null);
  const [amount, setAmount] = useState('');

  const load = useCallback(async () => {
    try {
      const [b, w, p] = await Promise.all([api.get('/bookings'), api.get('/wallet'), api.get('/payments/mine')]);
      setBookings(b.data.bookings); setWallet(w.data.wallet); setPayments(p.data.payments);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener('booking-update', load);
    return () => window.removeEventListener('booking-update', load);
  }, [load]);

  const act = async (fn, ok) => { try { await fn(); toast.success(ok); load(); } catch (e) { toast.error(e.message); } };
  const cancel = (b) => window.confirm('Cancel this booking?') && act(() => api.put(`/bookings/${b._id}/status`, { status: 'Cancelled' }), 'Booking cancelled');
  const pay = (b) => act(() => api.post(`/payments/pay/${b._id}`), 'Payment successful');
  const topup = (e) => { e.preventDefault(); act(() => api.post('/wallet/topup', { amount }), 'Wallet topped up').then(() => setAmount('')); };
  const showHist = async (b) => { try { setHist({ b, items: (await api.get(`/bookings/${b._id}/history`)).data.history }); } catch (e) { toast.error(e.message); } };
  const sendReview = async (e) => {
    e.preventDefault();
    await act(() => api.post('/reviews', { booking: rev.b._id, rating: Number(rev.rating), comment: rev.comment }), 'Review submitted');
    setRev(null);
  };

  if (loading) return <Spinner />;
  const tabs = ['bookings', 'wallet'];

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">{t('Customer')} {t('Dashboard')}</h1>
      <div className="mb-4 flex gap-2">
        {tabs.map((x) => <button key={x} onClick={() => setTab(x)} className={tab === x ? 'btn-primary btn-sm' : 'btn-outline btn-sm'}>{t(x === 'bookings' ? 'Bookings' : 'Wallet')}</button>)}
      </div>

      {tab === 'bookings' && (
        <div className="card overflow-x-auto p-0">
          <table className="w-full">
            <thead className="bg-slate-50"><tr>
              <th className="th">ID</th><th className="th">Service</th><th className="th">{t('Provider')}</th><th className="th">{t('Date')}</th>
              <th className="th">{t('Price')}</th><th className="th">{t('Status')}</th><th className="th">{t('Actions')}</th></tr></thead>
            <tbody>
              {bookings.length === 0 && <tr><td className="td text-center text-slate-400" colSpan={7}>{t('No data yet')}</td></tr>}
              {bookings.map((b) => (
                <tr key={b._id} className="border-t">
                  <td className="td font-mono text-xs">{b.bookingId}</td>
                  <td className="td">{b.service && b.service.title}</td>
                  <td className="td">{b.provider && b.provider.user && b.provider.user.name}</td>
                  <td className="td">{dt(b.scheduledStart)}</td>
                  <td className="td">{money(b.price)}</td>
                  <td className="td"><StatusBadge status={b.status} /> <StatusBadge status={b.paymentStatus} /></td>
                  <td className="td space-x-1 whitespace-nowrap">
                    {['Requested', 'Accepted'].includes(b.status) && <button className="btn-danger btn-sm" onClick={() => cancel(b)}>{t('Cancel')}</button>}
                    {b.status === 'Completed' && b.paymentStatus === 'Unpaid' && <button className="btn-primary btn-sm" onClick={() => pay(b)}>{t('Pay')}</button>}
                    {b.status === 'Completed' && <button className="btn-outline btn-sm" onClick={() => setRev({ b, rating: 5, comment: '' })}>⭐</button>}
                    <button className="btn-outline btn-sm" onClick={() => showHist(b)}>{t('History')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'wallet' && wallet && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card">
            <p className="text-sm text-slate-500">{t('Balance')}</p>
            <p className="text-3xl font-bold text-brand-600">{money(wallet.balance)}</p>
            <form onSubmit={topup} className="mt-4 flex gap-2">
              <input className="input" type="number" min="1" required placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
              <button className="btn-primary whitespace-nowrap">{t('Top up')}</button>
            </form>
            <h3 className="mb-2 mt-5 font-semibold">Receipts</h3>
            {payments.length === 0 ? <p className="text-sm text-slate-400">{t('No data yet')}</p> : payments.map((p) => (
              <div key={p._id} className="border-t py-2 text-sm">
                <b>{p.receiptNo}</b> · {money(p.amount)} · {dt(p.createdAt)}
              </div>
            ))}
          </div>
          <div className="card">
            <h3 className="mb-2 font-semibold">Transactions</h3>
            {wallet.transactions.length === 0 ? <p className="text-sm text-slate-400">{t('No data yet')}</p> :
              [...wallet.transactions].reverse().slice(0, 30).map((x) => (
                <div key={x._id} className="flex justify-between border-t py-2 text-sm">
                  <span>{x.description || x.type}<br /><span className="text-xs text-slate-400">{dt(x.createdAt)}</span></span>
                  <b className={x.type === 'payment' ? 'text-red-600' : 'text-green-600'}>{x.type === 'payment' ? '-' : '+'}{money(x.amount)}</b>
                </div>
              ))}
          </div>
        </div>
      )}

      {hist && (
        <Modal title={`${t('History')} – ${hist.b.bookingId}`} onClose={() => setHist(null)}>
          {hist.items.map((h) => (
            <div key={h._id} className="border-t py-2 text-sm">
              <StatusBadge status={h.status} /> <span className="text-slate-500">{dt(h.createdAt)} · {h.changedBy && h.changedBy.name}</span>
              {h.note && <div className="text-slate-600">{h.note}</div>}
            </div>
          ))}
        </Modal>
      )}

      {rev && (
        <Modal title={`Review ${rev.b.bookingId}`} onClose={() => setRev(null)}>
          <form onSubmit={sendReview} className="space-y-3">
            <select className="input" value={rev.rating} onChange={(e) => setRev({ ...rev, rating: e.target.value })}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'⭐'.repeat(n)}</option>)}
            </select>
            <textarea className="input" rows={3} placeholder="Comment" value={rev.comment} onChange={(e) => setRev({ ...rev, comment: e.target.value })} />
            <button className="btn-primary w-full">{t('Save')}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
