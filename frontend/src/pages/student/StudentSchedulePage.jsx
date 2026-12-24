import { useEffect, useState } from 'react';
import { CalendarDays, Clock, MapPin } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { CardsSkeleton } from '../../components/TableSkeleton';

const DAY_ORDER = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];

// صفحة الجدول الدراسي الأسبوعي للطالب مجمّعة حسب أيام الأسبوع
export default function StudentSchedulePage() {
  const { t } = useLanguage();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/student/schedule')
      .then((res) => setSchedules(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <CardsSkeleton count={3} />;
  }

  if (schedules.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-cream-dark p-10 text-center text-espresso-muted">
        {t('noSchedulesPublished')}
      </div>
    );
  }

  const grouped = DAY_ORDER.map((day) => ({
    day,
    slots: schedules.filter((s) => s.day_of_week === day),
  })).filter((g) => g.slots.length > 0);

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
      {grouped.map(({ day, slots }) => (
        <div key={day} className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
          <div className="px-5 py-3 bg-burgundy text-white flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-gold-light" />
            <h3 className="font-heading font-bold text-base">{t(day)}</h3>
          </div>
          <div className="p-4 space-y-3">
            {slots.map((slot) => (
              <div key={slot.id} className="p-3.5 rounded-lg bg-cream/60 border border-cream-dark">
                <p className="text-xs font-bold text-burgundy">{slot.course?.course_code}</p>
                <p className="font-semibold text-espresso text-sm mt-0.5">
                  {slot.course?.course_name}
                </p>
                <p className="text-xs text-espresso-muted mt-0.5">
                  {slot.course?.teacher?.name || t('unassigned')}
                </p>
                <div className="flex items-center justify-between text-xs text-espresso-muted mt-2.5 pt-2 border-t border-cream-dark">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-burgundy" />
                    {slot.start_time?.slice(0, 5)} - {slot.end_time?.slice(0, 5)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-burgundy" />
                    {slot.room_location || '-'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
