import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Send } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

// صفحة إرسال واستعراض الإشعارات المشتركة بين المدير والمعلم
export default function NotificationsView() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const isTeacher = user?.role === 'teacher';

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    target_role: isTeacher ? 'student' : 'all',
    title: '',
    message: '',
  });
  const [status, setStatus] = useState({ type: '', text: '' });
  const [sending, setSending] = useState(false);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.data || []);
    } catch {
      setStatus({ type: 'error', text: 'Failed to load notifications.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    setSending(true);
    setStatus({ type: '', text: '' });

    try {
      await api.post('/notifications', form);
      setStatus({ type: 'success', text: t('announcementSent') });
      setForm({ target_role: isTeacher ? 'student' : 'all', title: '', message: '' });
      fetchNotifications();
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.response?.data?.message || 'Failed to send announcement.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, is_read: true } : item))
      );
    } catch {
      // تجاهل خطأ التحديث غير الحرج
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* نموذج إرسال إشعار جديد */}
      <div className="lg:col-span-5">
        <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-6">
          <div className="flex items-center gap-2 mb-4">
            <Send className="w-5 h-5 text-burgundy" />
            <h3 className="font-heading text-lg font-bold text-espresso">{t('sendAnnouncement')}</h3>
          </div>

          {status.text && (
            <div
              className={`mb-4 p-3 rounded-lg text-sm border ${
                status.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {status.text}
            </div>
          )}

          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-espresso mb-1">{t('audience')}</label>
              <select
                value={form.target_role}
                onChange={(e) => setForm({ ...form, target_role: e.target.value })}
                disabled={isTeacher}
                className="w-full px-3.5 py-2.5 rounded-lg border border-cream-dark bg-white focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy disabled:bg-cream"
              >
                {!isTeacher && <option value="all">{t('allUsers')}</option>}
                {!isTeacher && <option value="teacher">{t('teachersOnly')}</option>}
                <option value="student">{t('studentsOnly')}</option>
              </select>
              {isTeacher && (
                <p className="text-xs text-espresso-muted mt-1">{t('teachersStudentsOnlyHint')}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-espresso mb-1">{t('title')}</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-espresso mb-1">{t('message')}</label>
              <textarea
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy"
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="w-full py-2.5 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark active:scale-[0.98] disabled:opacity-60 transition"
            >
              {sending ? t('sending') : t('publishAnnouncement')}
            </button>
          </form>
        </div>
      </div>

      {/* قائمة الإشعارات الواردة */}
      <div className="lg:col-span-7">
        <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-6">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="w-5 h-5 text-burgundy" />
            <h3 className="font-heading text-lg font-bold text-espresso">{t('inbox')}</h3>
          </div>

          {loading ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-20 rounded-xl bg-cream-dark/60" />
              <div className="h-20 rounded-xl bg-cream-dark/60" />
            </div>
          ) : notifications.length === 0 ? (
            <p className="text-sm text-espresso-muted py-8 text-center">{t('noNotificationsFound')}</p>
          ) : (
            <div className="space-y-3">
              {notifications.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border transition ${
                    item.is_read
                      ? 'bg-cream/40 border-cream-dark'
                      : 'bg-white border-burgundy/30 shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-espresso text-sm">{item.title}</h4>
                        {!item.is_read && (
                          <span className="px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full bg-gold-light text-burgundy-dark">
                            {t('newBadge')}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-espresso-muted mt-1">{item.message}</p>
                      <p className="text-xs text-espresso-muted/80 mt-2">
                        {t('from')}: {item.sender?.username || 'System'} | {t('target')}: {item.target_role}
                      </p>
                    </div>

                    {!item.is_read && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(item.id)}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-burgundy hover:bg-burgundy/10 transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t('markRead')}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
