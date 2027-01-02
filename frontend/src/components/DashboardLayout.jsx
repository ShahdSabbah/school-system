import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, CheckCircle2, Globe, GraduationCap, KeyRound, LogOut, Menu, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import ChangePasswordModal from './ChangePasswordModal';

// الهيكل المشترك للوحات التحكم مع دعم الاتجاهين RTL / LTR وزر تبديل اللغة وجرس الإشعارات
export default function DashboardLayout({ title, subtitleKey, navItems }) {
  const { user, logout } = useAuth();
  const { isRtl, toggleLanguage, t, lang } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const notificationsPath =
    user?.role === 'admin'
      ? '/admin/notifications'
      : user?.role === 'teacher'
        ? '/teacher/notifications'
        : '/student/notifications';

  // جلب قائمة الإشعارات لعرض العداد وآخر الإشعارات داخل القائمة المنسدلة للجرس
  const fetchNotifications = useCallback(() => {
    if (!user) return;
    api
      .get('/notifications')
      .then((res) => {
        setNotifications(res.data.data || []);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    fetchNotifications();
    const handleUpdate = () => fetchNotifications();

    // إيقاف الفحص الدوري عندما يكون تبويب المتصفح مخفياً وتحديثه فور العودة إليه
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchNotifications();
      }
    };

    window.addEventListener('notifications:updated', handleUpdate);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // تحديث عدد الإشعارات كل 60 ثانية فقط عندما يكون التبويب مرئياً
    const interval = window.setInterval(() => {
      if (!document.hidden) {
        fetchNotifications();
      }
    }, 60000);

    return () => {
      window.removeEventListener('notifications:updated', handleUpdate);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.clearInterval(interval);
    };
  }, [fetchNotifications, location.pathname]);

  // إغلاق القائمة المنسدلة للجرس عند الضغط خارجها
  useEffect(() => {
    if (!bellOpen) return;
    const handleOutside = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [bellOpen]);

  const handleQuickMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, is_read: true } : item))
      );
      window.dispatchEvent(new Event('notifications:updated'));
    } catch {
      // تجاهل خطأ التحديث غير الحرج
    }
  };

  const badgeLabel = unreadCount > 9 ? '9+' : String(unreadCount);
  const recentNotifications = notifications.slice(0, 5);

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
            const isNotificationsItem = item.labelKey === 'notifications';
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-gold-light text-burgundy-dark shadow-sm font-semibold'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t(item.labelKey)}</span>
                </span>
                {isNotificationsItem && unreadCount > 0 && (
                  <span className="px-1.5 min-w-[20px] h-5 rounded-full bg-red-500 text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums shadow-xs">
                    {badgeLabel}
                  </span>
                )}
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
            {/* زر جرس الإشعارات في الهيدر مع قائمة منسدلة لآخر الإشعارات */}
            <div ref={bellRef} className="relative">
              <button
                type="button"
                onClick={() => setBellOpen((prev) => !prev)}
                className="relative p-2 rounded-lg border border-cream-dark bg-white text-burgundy hover:border-burgundy/40 hover:bg-cream transition cursor-pointer"
                title={t('notifications')}
                aria-label={t('notifications')}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -end-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white">
                    {badgeLabel}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute end-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl bg-white border border-cream-dark shadow-xl overflow-hidden z-50 toast-slide-in">
                  <div className="px-4 py-3 border-b border-cream-dark bg-cream/50 flex items-center justify-between">
                    <h4 className="font-semibold text-sm text-espresso">{t('notifications')}</h4>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-burgundy/10 text-burgundy text-[11px] font-semibold tabular-nums">
                        {unreadCount} {lang === 'ar' ? 'جديد' : 'new'}
                      </span>
                    )}
                  </div>

                  {recentNotifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-xs text-espresso-muted">
                      {t('noNotificationsFound')}
                    </p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-cream-dark/60">
                      {recentNotifications.map((item) => (
                        <div
                          key={item.id}
                          className={`px-4 py-3 transition ${
                            item.is_read ? 'bg-white' : 'bg-gold-light/25'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-espresso leading-snug">
                              {item.title}
                            </p>
                            {!item.is_read && (
                              <button
                                type="button"
                                onClick={() => handleQuickMarkRead(item.id)}
                                className="text-burgundy hover:bg-burgundy/10 p-1 rounded shrink-0 cursor-pointer"
                                title={t('markRead')}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="text-[11px] text-espresso-muted line-clamp-2 mt-1">
                            {item.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      navigate(notificationsPath);
                    }}
                    className="w-full px-4 py-2.5 text-center text-xs font-semibold text-burgundy bg-cream/40 hover:bg-cream border-t border-cream-dark transition cursor-pointer"
                  >
                    {lang === 'ar' ? 'عرض كل الإشعارات' : 'View all notifications'}
                  </button>
                </div>
              )}
            </div>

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
