import { createContext, useContext, useEffect, useState } from 'react';
import { translations } from '../translations/translations';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  // استرجاع اللغة المحفوظة محلياً أو اعتماد الإنجليزية افتراضياً
  const [lang, setLang] = useState(() => localStorage.getItem('sms_lang') || 'en');
  const isRtl = lang === 'ar';

  // تحديث اتجاه الصفحة ولغة المستند تلقائياً عند التبديل
  useEffect(() => {
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    localStorage.setItem('sms_lang', lang);
  }, [lang, isRtl]);

  const toggleLanguage = () => {
    setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  };

  // دالة جلب النص المترجم حسب المفتاح
  const t = (key) => translations[lang]?.[key] ?? translations.en[key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, isRtl, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}
