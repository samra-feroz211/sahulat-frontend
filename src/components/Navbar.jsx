import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useLang();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const go = () => setOpen(false);

  return (
    <header className="sticky top-0 z-30 border-b bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="text-xl font-bold text-brand-600">Sahulat</Link>
        <button className="rounded p-2 md:hidden" onClick={() => setOpen(!open)}>☰</button>
        <nav className={`${open ? 'flex' : 'hidden'} absolute start-0 top-full w-full flex-col items-start gap-3 border-b bg-white p-4 md:static md:flex md:w-auto md:flex-row md:items-center md:border-0 md:p-0`}>
          <Link to="/" onClick={go} className="text-sm hover:text-brand-600">{t('Home')}</Link>
          {user && <Link to="/dashboard" onClick={go} className="text-sm hover:text-brand-600">{t('Dashboard')}</Link>}
          {user && <Link to="/profile" onClick={go} className="text-sm hover:text-brand-600">{t('Profile')}</Link>}
          <button className="btn-outline btn-sm" onClick={() => setLang(lang === 'en' ? 'ur' : 'en')}>{lang === 'en' ? 'اردو' : 'English'}</button>
          {user ? (
            <>
              <NotificationBell />
              <button className="btn-outline btn-sm" onClick={() => { logout(); go(); nav('/'); }}>{t('Logout')}</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={go} className="btn-outline btn-sm">{t('Login')}</Link>
              <Link to="/signup" onClick={go} className="btn-primary btn-sm">{t('Signup')}</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
