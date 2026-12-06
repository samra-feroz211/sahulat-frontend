import { createContext, useContext, useEffect, useState } from 'react';

const ur = {
  Home: 'ہوم', Login: 'لاگ ان', Signup: 'سائن اپ', Logout: 'لاگ آؤٹ', Dashboard: 'ڈیش بورڈ', Profile: 'پروفائل',
  'Find trusted services near you': 'اپنے قریب قابل اعتماد خدمات تلاش کریں',
  'Search services...': 'خدمات تلاش کریں...', 'All categories': 'تمام اقسام', 'Min price': 'کم از کم قیمت', 'Max price': 'زیادہ سے زیادہ قیمت',
  'Book now': 'بک کریں', Verified: 'تصدیق شدہ', Email: 'ای میل', Password: 'پاس ورڈ', Name: 'نام', Phone: 'فون',
  Customer: 'گاہک', Provider: 'سروس پرووائیڈر', Admin: 'ایڈمن', Bookings: 'بکنگز', Wallet: 'والٹ', Services: 'خدمات', Users: 'صارفین',
  Payments: 'ادائیگیاں', Overview: 'جائزہ', Providers: 'پرووائیڈرز', Status: 'حیثیت', Date: 'تاریخ', Price: 'قیمت', Actions: 'اقدامات',
  Pay: 'ادائیگی کریں', Cancel: 'منسوخ کریں', Save: 'محفوظ کریں', Balance: 'بیلنس', 'Top up': 'رقم شامل کریں', Address: 'پتہ', Notes: 'نوٹس',
  Earnings: 'آمدنی', Availability: 'دستیابی', Verification: 'تصدیق', Approve: 'منظور', Reject: 'مسترد', Notifications: 'اطلاعات',
  'Mark all read': 'سب پڑھ لیا', 'No data yet': 'ابھی کوئی ڈیٹا نہیں', Loading: 'لوڈ ہو رہا ہے', History: 'تاریخ'
};
const Ctx = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLang] = useState(localStorage.getItem('lang') || 'en');
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr';
    localStorage.setItem('lang', lang);
  }, [lang]);
  const t = (k) => (lang === 'ur' ? ur[k] || k : k);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
