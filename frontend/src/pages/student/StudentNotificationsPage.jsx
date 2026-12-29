import { useEffect, useState } from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';

// صندوق إشعارات الطالب (قراءة فقط وتحديد كمقروء)
export default function StudentNotificationsPage() {
  const { t } = useLanguage();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/notifications')
      .then((res) => setNotifications(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  const handleMarkRead = async (id) => {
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

  return (
    <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-6 max-w-4xl">
      <div className="flex items-center gap-2 mb-5">
        <Bell className="w-5 h-5 text-burgundy" />
        <h3 className="font-heading text-lg font-bold text-espresso">{t('announcementsAndAlerts')}</h3>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-20 rounded-xl bg-cream-dark/60" />
          <div className="h-20 rounded-xl bg-cream-dark/60" />
        </div>
      ) : notifications.length === 0 ? (
        <p className="text-sm text-espresso-muted py-10 text-center">{t('noNotificationsFound')}</p>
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
                    {t('from')}: {item.sender?.username || 'Administration'}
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
  );
}
