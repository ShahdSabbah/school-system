import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Globe, GraduationCap, KeyRound, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import ChangePasswordModal from './ChangePasswordModal';

// الهيكل المشترك للوحات التحكم مع دعم الاتجاهين RTL / LTR وزر تبديل اللغة
export default function DashboardLayout({ title, subtitleKey, navItems }) {
  const { user, logout } = useAuth();
  const { isRtl, toggleLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);

  const activeItem = navItems.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );
  const pageTitle = activeItem ? t(activeItem.labelKey) : title;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const displayName = user?.profile?.name || user?.username || 'User';

  return (
    <div className="min-h-screen flex bg-cream">
      {/* خلفية معتمة للشاشات الصغيرة عند فتح القائمة */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-espresso/50 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* القائمة الجانبية بالهوية العنابية والوردية ومتوافقة مع RTL */}
      <aside
        className={`no-print fixed lg:static inset-y-0 start-0 z-40 w-64 bg-burgundy-dark text-white flex flex-col transition-transform duration-200 ${
          sidebarOpen
            ? 'translate-x-0'
            : isRtl
              ? 'translate-x-full lg:translate-x-0'
              : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gold-light flex items-center justify-center text-burgundy-dark shadow">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-heading text-base font-bold leading-tight tracking-wide">
                {t('brand')}
              </h1>
              <p className="text-[11px] uppercase tracking-widest text-gold-light/90">
                {subtitleKey ? t(subtitleKey) : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="lg:hidden p-1 text-white/70 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-gold-light text-burgundy-dark shadow-sm font-semibold'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t(item.labelKey)}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => setPwModalOpen(true)}
            className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm text-white/80 hover:bg-white/10 hover:text-white transition"
          >
            <KeyRound className="w-4 h-4" />
            <span>{t('changePassword')}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm text-red-200 hover:bg-red-500/20 hover:text-white transition"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('signOut')}</span>
          </button>
        </div>
      </aside>

      {/* منطقة المحتوى الرئيسية */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-20 h-16 bg-white/90 backdrop-blur border-b border-cream-dark px-4 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden p-2 rounded-lg text-espresso hover:bg-cream"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="font-heading text-xl font-bold text-espresso">{pageTitle}</h2>
          </div>

          <div className="flex items-center gap-3">
            {/* زر التبديل بين الإنجليزية والعربية مع قلب اتجاه الصفحة */}
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cream-dark bg-white text-xs font-semibold text-burgundy hover:border-burgundy/40 hover:bg-cream transition cursor-pointer"
              title="Switch Language"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t('langSwitch')}</span>
            </button>

            <div className={`hidden sm:block ${isRtl ? 'text-left' : 'text-right'}`}>
              <p className="text-sm font-semibold text-espresso leading-tight">{displayName}</p>
              <p className="text-xs text-espresso-muted capitalize">
                {user?.role === 'admin'
                  ? t('admin')
                  : user?.role === 'teacher'
                    ? t('teacherRole')
                    : t('studentRole')}
              </p>
            </div>
            <div className="w-9 h-9 rounded-full bg-burgundy text-gold-light font-semibold flex items-center justify-center text-sm uppercase">
              {displayName.charAt(0)}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <ChangePasswordModal isOpen={pwModalOpen} onClose={() => setPwModalOpen(false)} />
    </div>
  );
}
