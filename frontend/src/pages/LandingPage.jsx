import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Mail,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

// الصفحة الرئيسية العامة للمدرسة قبل تسجيل الدخول
export default function LandingPage() {
  const { user } = useAuth();
  const { toggleLanguage, t } = useLanguage();
  const [data, setData] = useState({
    stats: { students_count: 0, teachers_count: 0, courses_count: 0 },
    courses: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/public/overview')
      .then((res) => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const portalPath = user
    ? { admin: '/admin', teacher: '/teacher', student: '/student' }[user.role] || '/login'
    : '/login';

  return (
    <div className="min-h-screen bg-cream text-espresso flex flex-col">
      {/* شريط التنقل العلوي */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-cream-dark">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-burgundy text-white flex items-center justify-center shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="font-heading text-lg font-bold text-espresso">{t('brand')}</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-espresso-muted">
            <a href="#home" className="hover:text-burgundy transition">
              {t('home')}
            </a>
            <a href="#portals" className="hover:text-burgundy transition">
              {t('about')}
            </a>
            <a href="#courses" className="hover:text-burgundy transition">
              {t('courses')}
            </a>
            <a href="#contact" className="hover:text-burgundy transition">
              {t('contact')}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cream-dark bg-white text-xs font-semibold text-burgundy hover:border-burgundy/40 transition cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t('langSwitch')}</span>
            </button>
            <Link
              to={portalPath}
              className="px-4 py-2 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark active:scale-[0.98] transition shadow-xs"
            >
              {user ? t('goToPortal') : t('signIn')}
            </Link>
          </div>
        </div>
      </header>

      {/* القسم الرئيسي (Hero) مع بطاقة معاينة بصرية للنظام */}
      <section id="home" className="bg-burgundy-dark text-white relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-20 relative z-10 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <div className="max-w-2xl space-y-5">
              <p className="inline-block px-3 py-1 rounded-full bg-white/10 text-gold-light text-xs font-semibold tracking-wide">
                {t('heroEyebrow')}
              </p>
              <h1 className="font-heading text-4xl sm:text-5xl font-bold leading-tight">
                {t('heroTitle')}
              </h1>
              <p className="text-white/75 text-base sm:text-lg leading-relaxed">
                {t('heroSubtitle')}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to={portalPath}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gold-light text-burgundy-dark text-sm font-bold hover:bg-white transition shadow-sm"
                >
                  <span>{user ? t('goToPortal') : t('signIn')}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
                <a
                  href="#courses"
                  className="px-6 py-3 rounded-lg border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition"
                >
                  {t('exploreCourses')}
                </a>
              </div>
            </div>

            {/* شريط الأرقام الحقيقية من قاعدة البيانات */}
            <div className="grid grid-cols-3 gap-4 sm:gap-6 max-w-xl mt-12 pt-8 border-t border-white/15">
              <div>
                <p className="font-heading text-3xl font-bold text-gold-light tabular-nums">
                  {loading ? '-' : data.stats.students_count}
                </p>
                <p className="text-xs text-white/70 mt-1">{t('students')}</p>
              </div>
              <div>
                <p className="font-heading text-3xl font-bold text-gold-light tabular-nums">
                  {loading ? '-' : data.stats.teachers_count}
                </p>
                <p className="text-xs text-white/70 mt-1">{t('teachers')}</p>
              </div>
              <div>
                <p className="font-heading text-3xl font-bold text-gold-light tabular-nums">
                  {loading ? '-' : data.stats.courses_count}
                </p>
                <p className="text-xs text-white/70 mt-1">{t('courses')}</p>
              </div>
            </div>
          </div>

          {/* بطاقة معاينة بصرية للنظام مرتبطة بالبيانات الحقيقية */}
          <div className="lg:col-span-5 hidden lg:block">
            <div className="relative">
              <div className="absolute -inset-3 rounded-3xl bg-gold-light/10 blur-xl pointer-events-none" />
              <div className="relative bg-white text-espresso rounded-2xl shadow-2xl border border-white/20 p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-cream-dark">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-burgundy text-gold-light flex items-center justify-center">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <span className="font-heading font-bold text-sm">{t('brand')}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-gold-light" />
                    <span className="w-2.5 h-2.5 rounded-full bg-cream-dark" />
                    <span className="w-2.5 h-2.5 rounded-full bg-burgundy/40" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-cream border border-cream-dark">
                    <p className="text-[11px] font-semibold text-espresso-muted uppercase">
                      {t('students')}
                    </p>
                    <p className="font-heading text-2xl font-bold text-burgundy mt-0.5 tabular-nums">
                      {loading ? '-' : data.stats.students_count}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-cream border border-cream-dark">
                    <p className="text-[11px] font-semibold text-espresso-muted uppercase">
                      {t('courses')}
                    </p>
                    <p className="font-heading text-2xl font-bold text-burgundy mt-0.5 tabular-nums">
                      {loading ? '-' : data.stats.courses_count}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-espresso-muted">
                    {t('featuredCourses')}
                  </p>
                  {(loading ? [] : data.courses.slice(0, 3)).map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-cream/60 border border-cream-dark"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-burgundy" dir="ltr">{c.course_code}</p>
                        <p className="text-xs font-medium text-espresso truncate" dir="ltr">
                          {c.course_name}
                        </p>
                      </div>
                      <span className="text-[11px] text-espresso-muted shrink-0 tabular-nums">
                        {c.students_count} {t('students')}
                      </span>
                    </div>
                  ))}
                  {loading && (
                    <div className="space-y-2 animate-pulse">
                      <div className="h-10 rounded-lg bg-cream-dark/60" />
                      <div className="h-10 rounded-lg bg-cream-dark/60" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* قسم البوابات الثلاث */}
      <section id="portals" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 w-full">
        <div className="text-center max-w-xl mx-auto mb-10">
          <h2 className="font-heading text-3xl font-bold text-espresso">{t('portalsTitle')}</h2>
          <p className="text-sm text-espresso-muted mt-2">{t('portalsSubtitle')}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-cream-dark p-6 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-heading text-lg font-bold text-espresso">{t('adminPortal')}</h3>
            <p className="text-sm text-espresso-muted mt-2 leading-relaxed">{t('adminPortalDesc')}</p>
          </div>

          <div className="bg-white rounded-xl border border-cream-dark p-6 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-gold-light/70 text-burgundy-dark flex items-center justify-center mb-4">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h3 className="font-heading text-lg font-bold text-espresso">{t('teacherPortal')}</h3>
            <p className="text-sm text-espresso-muted mt-2 leading-relaxed">{t('teacherPortalDesc')}</p>
          </div>

          <div className="bg-white rounded-xl border border-cream-dark p-6 shadow-xs">
            <div className="w-11 h-11 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center mb-4">
              <LayoutDashboard className="w-5 h-5" />
            </div>
            <h3 className="font-heading text-lg font-bold text-espresso">{t('studentPortal')}</h3>
            <p className="text-sm text-espresso-muted mt-2 leading-relaxed">{t('studentPortalDesc')}</p>
          </div>
        </div>
      </section>

      {/* قسم المواد الدراسية المتاحة من الباك إند */}
      <section id="courses" className="bg-white border-y border-cream-dark py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-heading text-3xl font-bold text-espresso">{t('featuredCourses')}</h2>
              <p className="text-sm text-espresso-muted mt-1.5">{t('featuredCoursesSubtitle')}</p>
            </div>
            <Link
              to={portalPath}
              className="text-sm font-semibold text-burgundy hover:underline inline-flex items-center gap-1"
            >
              <span>{t('signIn')}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </div>

          {loading ? (
            <div className="grid md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-44 rounded-xl bg-cream animate-pulse" />
              ))}
            </div>
          ) : data.courses.length === 0 ? (
            <p className="text-sm text-espresso-muted text-center py-8">{t('noCoursesYet')}</p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.courses.map((course) => (
                <div
                  key={course.id}
                  className="bg-cream/50 rounded-xl border border-cream-dark p-6 flex flex-col hover:border-burgundy/30 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-md bg-burgundy/10 text-burgundy text-xs font-bold">
                      {course.course_code}
                    </span>
                    <span className="text-xs text-espresso-muted tabular-nums">
                      {course.credit_hours} {t('credits')}
                    </span>
                  </div>
                  <h3 className="font-heading text-xl font-bold text-espresso mt-3">
                    {course.course_name}
                  </h3>
                  <p className="text-sm text-espresso-muted mt-1.5 flex-1">
                    {course.description || t('noDescription')}
                  </p>
                  <div className="flex items-center justify-between text-xs text-espresso-muted mt-4 pt-3 border-t border-cream-dark">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-burgundy" />
                      {course.teacher_name || t('unassigned')}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Users className="w-3.5 h-3.5 text-burgundy" />
                      {course.students_count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* التذييل والتواصل */}
      <footer id="contact" className="bg-burgundy-dark text-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h3 className="font-heading text-lg font-bold">{t('contactTitle')}</h3>
            <p className="text-xs text-white/70 mt-1">{t('contactSubtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-white/80">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-gold-light" />
              Gaza, Palestine
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-gold-light" />
              info@school.edu
            </span>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
          {t('footerRights')}
        </div>
      </footer>
    </div>
  );
}
