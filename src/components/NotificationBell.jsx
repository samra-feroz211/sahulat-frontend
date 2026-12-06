import { useCallback, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import api, { dt } from '../api';
import { useLang } from '../context/LangContext';

export default function NotificationBell() {
  const { t } = useLang();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    try { const r = await api.get('/notifications'); setItems(r.data.notifications); setUnread(r.data.unread); } catch (e) { /* ignore */ }
  }, []);

  useEffect(() => {
    load();
    const socket = io('/', { auth: { token: localStorage.getItem('token') } });
    socket.on('notification', (n) => { setItems((p) => [n, ...p]); setUnread((u) => u + 1); toast(n.title + (n.message ? ': ' + n.message : ''), { icon: '🔔' }); });
    socket.on('booking:update', () => window.dispatchEvent(new Event('booking-update')));
    return () => socket.disconnect();
  }, [load]);

  const read = async (n) => {
    if (n.isRead) return;
    await api.put(`/notifications/${n._id}/read`);
    setItems((p) => p.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
    setUnread((u) => Math.max(0, u - 1));
  };
  const readAll = async () => { await api.put('/notifications/read-all'); setItems((p) => p.map((x) => ({ ...x, isRead: true }))); setUnread(0); };

  return (
    <div className="relative">
      <button className="relative rounded-lg p-2 hover:bg-slate-100" onClick={() => setOpen(!open)} aria-label="Notifications">
        <span className="text-xl">🔔</span>
        {unread > 0 && <span className="absolute -end-0.5 -top-0.5 rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="absolute end-0 z-40 mt-2 w-80 max-w-[90vw] rounded-xl border bg-white shadow-xl">
          <div className="flex items-center justify-between border-b p-3">
            <b className="text-sm">{t('Notifications')}</b>
            <button className="text-xs text-brand-600" onClick={readAll}>{t('Mark all read')}</button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {items.length === 0 && <p className="p-4 text-center text-sm text-slate-400">{t('No data yet')}</p>}
            {items.map((n) => (
              <div key={n._id} onClick={() => read(n)} className={`cursor-pointer border-b p-3 text-sm ${n.isRead ? '' : 'bg-brand-50'}`}>
                <div className="font-medium">{n.title}</div>
                {n.message && <div className="text-slate-600">{n.message}</div>}
                <div className="mt-1 text-[11px] text-slate-400">{dt(n.createdAt)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
