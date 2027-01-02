import { useEffect, useState } from 'react';
import { CalendarDays, Clock, GraduationCap, MapPin } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { CardsSkeleton } from '../../components/TableSkeleton';

const DAY_ORDER = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];

// صفحة الجدول الدراسي الأسبوعي للطالب بتصميم أفقي متناسق بدون فراغات غير متساوية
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
    slots: schedules
      .filter((s) => s.day_of_week === day)
      .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || '')),
  })).filter((g) => g.slots.length > 0);

  return (
    <div className="space-y-4">
      {grouped.map(({ day, slots }) => (
        <div
          key={day}
          className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden"
        >
          <div className="px-5 py-3 bg-burgundy text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-gold-light" />
              <h3 className="font-heading font-bold text-base">{t(day)}</h3>
            </div>
            <span className="text-xs text-gold-light tabular-nums">
              {slots.length} {t('slots')}
            </span>
          </div>

          <div className="divide-y divide-cream-dark">
            {slots.map((slot) => (
              <div
                key={slot.id}
                className="px-5 py-3.5 grid sm:grid-cols-12 gap-3 items-center hover:bg-cream/40 transition"
              >
                <div className="sm:col-span-3 flex items-center gap-1.5 text-xs font-semibold text-burgundy tabular-nums" dir="ltr">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {slot.start_time?.slice(0, 5)} - {slot.end_time?.slice(0, 5)}
                  </span>
                </div>

                <div className="sm:col-span-4 min-w-0">
                  <div className="flex items-center gap-2 min-w-0" dir="ltr">
                    <span className="px-2 py-0.5 rounded bg-burgundy/10 text-burgundy text-[11px] font-bold shrink-0">
                      {slot.course?.course_code}
                    </span>
                    <span className="font-semibold text-sm text-espresso truncate">
                      {slot.course?.course_name}
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-3 flex items-center gap-1.5 text-xs text-espresso-muted min-w-0">
                  <GraduationCap className="w-3.5 h-3.5 text-burgundy shrink-0" />
                  <span className="truncate">{slot.course?.teacher?.name || t('unassigned')}</span>
                </div>

                <div className="sm:col-span-2 flex items-center sm:justify-end gap-1.5 text-xs text-espresso-muted" dir="ltr">
                  <MapPin className="w-3.5 h-3.5 text-burgundy shrink-0" />
                  <span>{slot.room_location || '-'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
