import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarCheck, CalendarDays, FileText, Users } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { CardsSkeleton } from '../../components/TableSkeleton';

// الصفحة الرئيسية للمعلم وتعرض المواد المكلف بتدريسها فقط
export default function TeacherCoursesPage() {
  const { t, lang } = useLanguage();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/teacher/my-courses')
      .then((res) => setCourses(res.data.data || []))
      .catch(() => setError('Failed to load your assigned courses.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <CardsSkeleton count={3} />;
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
      <div className="bg-burgundy-dark text-white rounded-xl p-5 shadow-sm flex items-center justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-bold">{t('myCourses')}</h3>
          <p className="text-white/75 text-sm mt-0.5">{t('manageGradesAndMaterials')}</p>
        </div>
        <div className="px-4 py-2 rounded-lg bg-white/10 text-center shrink-0">
          <p className="font-heading text-2xl font-bold text-gold-light tabular-nums">{courses.length}</p>
          <p className="text-[11px] text-white/75">{t('courses')}</p>
        </div>
      </div>

      {courses.length === 0 ? (
        <div className="bg-white rounded-xl border border-cream-dark p-10 text-center text-espresso-muted">
          {t('noAssignedCourses')}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {courses.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden flex flex-col hover:border-burgundy/25 hover:shadow-sm transition"
            >
              <div className="h-1 bg-burgundy" />
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-md bg-burgundy/10 text-burgundy text-xs font-bold">
                      {course.course_code}
                    </span>
                    {course.status === 'disabled' && (
                      <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold">
                        {lang === 'ar' ? 'معطلة' : 'Disabled'}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-espresso-muted tabular-nums">
                    {course.credit_hours} {t('credits')}
                  </span>
                </div>

                <h4 className="font-heading text-xl font-bold text-espresso mt-3">
                  {course.course_name}
                </h4>
                <p className="text-sm text-espresso-muted mt-1 flex-1">
                  {course.description || t('noDescription')}
                </p>

                <div className="flex items-center gap-4 text-xs text-espresso-muted mt-4 pt-3 border-t border-cream-dark">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Users className="w-3.5 h-3.5 text-burgundy" />
                    {course.students_count ?? 0} {t('students')}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <CalendarDays className="w-3.5 h-3.5 text-burgundy" />
                    {course.schedules?.length || 0} {t('slots')}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4">
                  <Link
                    to={`/teacher/courses/${course.id}/students`}
                    className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark active:scale-[0.98] transition"
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('grades')}</span>
                  </Link>
                  <Link
                    to={`/teacher/courses/${course.id}/attendance`}
                    className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg border border-burgundy/30 text-burgundy text-xs font-semibold hover:bg-burgundy/5 transition"
                  >
                    <CalendarCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('attendance')}</span>
                  </Link>
                  <Link
                    to={`/teacher/courses/${course.id}/materials`}
                    className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg border border-burgundy/30 text-burgundy text-xs font-semibold hover:bg-burgundy/5 transition"
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('materials')}</span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
