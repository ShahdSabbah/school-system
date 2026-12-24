import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  Clock,
  GraduationCap,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { CardsSkeleton } from '../../components/TableSkeleton';

// الصفحة الرئيسية للطالب بتوزيع أفقي نظيف وهادئ بدون ازدحام بصري
export default function StudentDashboard() {
  const { t } = useLanguage();
  const [profile, setProfile] = useState(null);
  const [courses, setCourses] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [average, setAverage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/student/profile'),
      api.get('/student/my-courses'),
      api.get('/student/my-grades'),
      api.get('/student/schedule'),
      api.get('/notifications'),
    ])
      .then(([profileRes, coursesRes, gradesRes, scheduleRes, notifRes]) => {
        setProfile(profileRes.data.data);
        setCourses(coursesRes.data.data || []);
        setAverage(gradesRes.data.average);
        setSchedules((scheduleRes.data.data || []).slice(0, 4));
        setNotifications((notifRes.data.data || []).slice(0, 3));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <CardsSkeleton count={3} />;
  }

  return (
    <div className="space-y-8">
      {/* الصف 1: ترحيب خفيف مع 3 بطاقات إحصائيات نظيفة */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-burgundy">
            {profile?.academic_year || t('studentPortal')}
          </p>
          <h3 className="font-heading text-2xl sm:text-3xl font-bold text-espresso mt-0.5">
            {t('welcomeStudent')}, {profile?.name}
          </h3>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="bg-white rounded-xl border border-cream-dark px-4 py-2.5 flex items-center gap-3 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-burgundy/10 text-burgundy flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-espresso-muted leading-none">{t('courses')}</p>
              <p className="font-heading text-lg font-bold text-espresso tabular-nums mt-0.5">
                {courses.length}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-cream-dark px-4 py-2.5 flex items-center gap-3 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-gold-light/70 text-burgundy-dark flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-espresso-muted leading-none">{t('overallAverage')}</p>
              <p className="font-heading text-lg font-bold text-espresso tabular-nums mt-0.5">
                {average !== null ? `${average}%` : '-'}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-cream-dark px-4 py-2.5 flex items-center gap-3 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-burgundy/10 text-burgundy flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-espresso-muted leading-none">{t('academicYear')}</p>
              <p className="text-sm font-bold text-espresso mt-0.5" dir="ltr">
                {profile?.academic_year || '-'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* الصف 2: المواد المسجلة بـ 3 أعمدة متوازنة وبسيطة */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-heading text-lg font-bold text-espresso">{t('myCourses')}</h4>
          <Link to="/student/grades" className="text-xs font-semibold text-burgundy hover:underline">
            {t('viewMyGrades')}
          </Link>
        </div>

        {courses.length === 0 ? (
          <div className="bg-white rounded-xl border border-cream-dark p-10 text-center text-espresso-muted text-sm">
            {t('notEnrolledYet')}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {courses.map((course) => (
              <Link
                key={`${course.id}-${course.semester}-${course.academic_year}`}
                to={`/student/courses/${course.id}`}
                className="group bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden flex flex-col hover:border-burgundy/35 hover:shadow-md transition"
              >
                <div className="h-1 bg-burgundy group-hover:bg-burgundy-light transition" />
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-burgundy/10 text-burgundy text-xs font-bold" dir="ltr">
                      {course.course_code}
                    </span>
                    <span className="text-[11px] text-espresso-muted" dir="ltr">
                      {course.semester} {course.academic_year}
                    </span>
                  </div>

                  <h5 className="font-heading text-lg font-bold text-espresso mt-3 group-hover:text-burgundy transition" dir="ltr">
                    {course.course_name}
                  </h5>

                  <div className="flex items-center justify-between text-xs mt-5 pt-3 border-t border-cream-dark">
                    <span className="inline-flex items-center gap-1.5 text-espresso-muted">
                      <GraduationCap className="w-4 h-4 text-burgundy" />
                      {course.teacher?.name || t('unassigned')}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-burgundy">
                      {t('openCourse')}
                      <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* الصف 3: عمودان متساويان للجدول الأسبوعي وآخر الإعلانات */}
      <div className="grid md:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-5">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-heading text-base font-bold text-espresso flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-burgundy" />
              <span>{t('upcomingSchedule')}</span>
            </h4>
            <Link to="/student/schedule" className="text-xs font-semibold text-burgundy hover:underline">
              {t('viewAll')}
            </Link>
          </div>

          {schedules.length === 0 ? (
            <p className="text-xs text-espresso-muted py-4">{t('noSchedulesPublished')}</p>
          ) : (
            <div className="divide-y divide-cream-dark">
              {schedules.map((slot) => (
                <div key={slot.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-espresso truncate" dir="ltr">
                      {slot.course?.course_code} - {slot.course?.course_name}
                    </p>
                    <p className="text-xs text-espresso-muted mt-0.5 inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      <span dir="ltr">{slot.room_location || '-'}</span>
                    </p>
                  </div>
                  <div className="text-end shrink-0">
                    <p className="text-xs font-bold text-burgundy">{t(slot.day_of_week)}</p>
                    <p className="text-xs text-espresso-muted tabular-nums inline-flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span dir="ltr">{slot.start_time?.slice(0, 5)}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-5">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-heading text-base font-bold text-espresso flex items-center gap-2">
              <Bell className="w-4 h-4 text-burgundy" />
              <span>{t('recentAnnouncements')}</span>
            </h4>
            <Link to="/student/notifications" className="text-xs font-semibold text-burgundy hover:underline">
              {t('viewAll')}
            </Link>
          </div>

          {notifications.length === 0 ? (
            <p className="text-xs text-espresso-muted py-4">{t('noNotificationsFound')}</p>
          ) : (
            <div className="divide-y divide-cream-dark">
              {notifications.map((n) => (
                <div key={n.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-espresso truncate">{n.title}</p>
                    {!n.is_read && (
                      <span className="w-2 h-2 rounded-full bg-burgundy shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-espresso-muted mt-0.5 line-clamp-2">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
