import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Globe, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

// صفحة تسجيل الدخول ببطاقة وسطية نظيفة ودعم AR / EN
export default function LoginPage() {
  const { login } = useAuth();
  const { toggleLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [loginValue, setLoginValue] = useState(
    () => localStorage.getItem('sms_remembered_login') || ''
  );
  const [rememberMe, setRememberMe] = useState(
    () => Boolean(localStorage.getItem('sms_remembered_login'))
  );
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const user = await login({ login: loginValue, password });

      if (rememberMe) {
        localStorage.setItem('sms_remembered_login', loginValue);
      } else {
        localStorage.removeItem('sms_remembered_login');
      }

      const routes = {
        admin: '/admin',
        teacher: '/teacher',
        student: '/student/dashboard',
      };
      navigate(routes[user.role] || '/login', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email, username, or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center auth-bg px-4 py-10 relative overflow-hidden">
      {/* زر تبديل اللغة في زاوية صفحة الدخول */}
      <button
        type="button"
        onClick={toggleLanguage}
        className="absolute top-5 end-5 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cream-dark bg-white/90 text-xs font-semibold text-burgundy hover:border-burgundy/40 transition shadow-xs cursor-pointer"
      >
        <Globe className="w-3.5 h-3.5" />
        <span>{t('langSwitch')}</span>
      </button>

      {/* إطارات هندسية متناسقة حول البطاقة الوسطية */}
      <div className="w-full max-w-[420px] relative z-10">
        <div className="hidden sm:block absolute -top-6 -end-6 w-28 h-28 rounded-2xl bg-burgundy/10 border border-burgundy/15 -z-10" />
        <div className="hidden sm:block absolute -bottom-6 -start-6 w-32 h-32 rounded-2xl bg-burgundy text-gold-light/20 -z-10 opacity-90 shadow-lg" />
        <div className="hidden sm:block absolute -bottom-10 -start-10 w-24 h-24 rounded-2xl border-2 border-gold/40 -z-20" />

        <div className="bg-white rounded-2xl shadow-[0_14px_45px_rgba(56,13,24,0.12)] border border-cream-dark/90 p-8 sm:p-9">
          <div className="flex items-center justify-center gap-2.5 mb-7">
            <div className="w-10 h-10 rounded-xl bg-burgundy text-white flex items-center justify-center shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="font-heading text-xl font-bold text-espresso tracking-tight">
              {t('brand')}
            </span>
          </div>

          <h1 className="text-xl font-bold text-espresso">{t('welcomeBack')}</h1>
          <p className="text-sm text-espresso-muted mt-1">{t('signInSubtitle')}</p>

          {error && (
            <div className="mt-5 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-espresso-muted mb-1.5">
                {t('emailOrUsername')}
              </label>
              <input
                type="text"
                required
                placeholder={t('emailPlaceholder')}
                value={loginValue}
                onChange={(e) => setLoginValue(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-cream-dark bg-white text-sm text-espresso placeholder:text-espresso-muted/50 focus:outline-none focus:ring-2 focus:ring-burgundy/25 focus:border-burgundy transition"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-espresso-muted mb-1.5">
                {t('password')}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder={t('passwordPlaceholder')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full ps-3.5 pe-10 py-2.5 rounded-lg border border-cream-dark bg-white text-sm text-espresso placeholder:text-espresso-muted/50 focus:outline-none focus:ring-2 focus:ring-burgundy/25 focus:border-burgundy transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-espresso-muted hover:text-burgundy transition"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2 text-sm text-espresso-muted cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-cream-dark text-burgundy focus:ring-burgundy/30 accent-burgundy"
                />
                <span>{t('rememberMe')}</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark active:scale-[0.98] disabled:opacity-60 transition shadow-sm cursor-pointer mt-2"
            >
              {submitting ? t('signingIn') : t('signIn')}
            </button>
          </form>

          <p className="mt-6 pt-5 border-t border-cream-dark text-center text-xs text-espresso-muted">
            {t('university')}
          </p>
        </div>
      </div>
    </div>
  );
}
