import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarCheck, CalendarDays, Clock, MapPin, Printer } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { CardsSkeleton } from '../../components/TableSkeleton';
import PrintHeader from '../../components/PrintHeader';

const DAY_ORDER = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];

// صفحة الجدول الدراسي الأسبوعي للمعلم مرتبة حسب الأيام والأوقات
export default function TeacherSchedulePage() {
  const { t, lang } = useLanguage();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/teacher/my-courses')
      .then((res) => setCourses(res.data.data || []))
      .catch(() =>
        setError(lang === 'ar' ? 'فشل تحميل الجدول الدراسي.' : 'Failed to load your schedule.')
      )
      .finally(() => setLoading(false));
  }, [lang]);

  // تجميع جميع حصص مواد المعلم حسب اليوم وترتيبها حسب وقت البداية
  const { groupedDays, totalSlots } = useMemo(() => {
    const map = {};
    let count = 0;

    courses.forEach((course) => {
      (course.schedules || []).forEach((slot) => {
        count += 1;
        const day = slot.day_of_week || 'Saturday';
        if (!map[day]) map[day] = [];
        map[day].push({
          ...slot,
          course_id: course.id,
          course_code: course.course_code,
          course_name: course.course_name,
          course_status: course.status,
        });
      });
    });

    const days = DAY_ORDER.filter((day) => map[day]?.length).map((day) => ({
      day,
      slots: map[day].sort((a, b) => (a.start_time || '').localeCompare(b.start_time || '')),
    }));

    return { groupedDays: days, totalSlots: count };
  }, [courses]);

  if (loading) {
    return <CardsSkeleton count={4} />;
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PrintHeader
        title={lang === 'ar' ? 'الجدول الدراسي للمعلم' : 'Teacher Weekly Schedule'}
        subtitle={`${totalSlots} ${t('slots')}`}
      />

      <div className="no-print bg-burgundy-dark text-white rounded-xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-gold-light" />
            <span>{t('schedule')}</span>
          </h3>
          <p className="text-white/75 text-sm mt-0.5">
            {lang === 'ar'
              ? 'مواعيد محاضراتك الأسبوعية مرتبة حسب اليوم والوقت.'
              : 'Your weekly teaching sessions organized by day and time.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-4 py-2 rounded-lg bg-white/10 text-center">
            <p className="font-heading text-xl font-bold text-gold-light tabular-nums">
              {totalSlots}
            </p>
            <p className="text-[11px] text-white/75">{t('slots')}</p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-gold-light text-burgundy-dark text-xs font-bold hover:bg-white transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{t('print')}</span>
          </button>
        </div>
      </div>

      {groupedDays.length === 0 ? (
        <div className="bg-white rounded-xl border border-cream-dark p-10 text-center text-espresso-muted text-sm">
          {t('noSchedulesYet')}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {groupedDays.map(({ day, slots }) => (
            <div
              key={day}
              className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden flex flex-col"
            >
              <div className="px-5 py-3 bg-burgundy text-white flex items-center justify-between">
                <h4 className="font-heading font-bold text-base">{t(day)}</h4>
                <span className="text-xs text-gold-light tabular-nums">
                  {slots.length} {t('slots')}
                </span>
              </div>

              <div className="divide-y divide-cream-dark flex-1">
                {slots.map((slot) => {
                  const isDisabled = slot.course_status === 'disabled';
                  return (
                    <div key={slot.id} className="p-4 space-y-2.5 hover:bg-cream/30 transition">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="px-2 py-0.5 rounded bg-burgundy/10 text-burgundy text-xs font-bold shrink-0"
                            dir="ltr"
                          >
                            {slot.course_code}
                          </span>
                          {isDisabled && (
                            <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold shrink-0">
                              {lang === 'ar' ? 'معطلة' : 'Disabled'}
                            </span>
                          )}
                        </div>
                        <span
                          className="inline-flex items-center gap-1 text-xs font-semibold text-burgundy tabular-nums shrink-0"
                          dir="ltr"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          {slot.start_time?.slice(0, 5)} - {slot.end_time?.slice(0, 5)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-sm text-espresso truncate" dir="ltr">
                          {slot.course_name}
                        </p>
                        <span
                          className="inline-flex items-center gap-1 text-xs text-espresso-muted shrink-0"
                          dir="ltr"
                        >
                          <MapPin className="w-3.5 h-3.5 text-burgundy" />
                          {slot.room_location || '-'}
                        </span>
                      </div>

                      <div className="no-print flex items-center gap-2 pt-1">
                        <Link
                          to={`/teacher/courses/${slot.course_id}/students`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-burgundy/10 text-burgundy text-[11px] font-semibold hover:bg-burgundy hover:text-white transition"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>{t('grades')}</span>
                        </Link>
                        <Link
                          to={`/teacher/courses/${slot.course_id}/attendance`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-burgundy/25 text-burgundy text-[11px] font-semibold hover:bg-burgundy/5 transition"
                        >
                          <CalendarCheck className="w-3 h-3" />
                          <span>{t('attendance')}</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
