import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, GraduationCap } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { CardsSkeleton } from '../../components/TableSkeleton';

// صفحة المواد المسجل بها الطالب مع رابط لمذكرات كل مادة
export default function StudentCoursesPage() {
  const { t, lang } = useLanguage();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/student/my-courses')
      .then((res) => setCourses(res.data.data || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <CardsSkeleton count={3} />;
  }

  if (courses.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-cream-dark p-10 text-center text-espresso-muted">
        {t('notEnrolledYet')}
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
      {courses.map((course) => {
        const isDisabled = course.status === 'disabled';
        return (
        <div
          key={`${course.id}-${course.semester}-${course.academic_year}`}
          className={`bg-white rounded-xl border shadow-xs overflow-hidden flex flex-col transition ${
            isDisabled
              ? 'border-red-200 opacity-90'
              : 'border-cream-dark hover:border-burgundy/25 hover:shadow-sm'
          }`}
        >
          <div className={`h-1 ${isDisabled ? 'bg-red-500' : 'bg-burgundy'}`} />
          <div className="p-5 flex-1 flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="px-2.5 py-0.5 rounded-md bg-burgundy/10 text-burgundy text-xs font-bold">
                  {course.course_code}
                </span>
                {isDisabled && (
                  <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold">
                    {lang === 'ar' ? 'معطلة / غير متاحة' : 'Disabled'}
                  </span>
                )}
              </div>
              <span className="text-xs text-espresso-muted">
                {course.semester} {course.academic_year}
              </span>
            </div>

            <h3 className="font-heading text-xl font-bold text-espresso mt-3">
              {course.course_name}
            </h3>
            {isDisabled && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 mt-2">
                {lang === 'ar'
                  ? 'هذه المادة لم تعد متاحة وتم إيقافها من الإدارة.'
                  : 'This course is no longer available and has been disabled.'}
              </p>
            )}
            <p className="text-sm text-espresso-muted mt-1 flex-1">
              {course.description || t('noDescription')}
            </p>

            <div className="flex items-center justify-between text-xs text-espresso-muted mt-4 pt-3 border-t border-cream-dark">
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-burgundy" />
                {course.teacher?.name || t('unassigned')}
              </span>
              <span className="tabular-nums">
                {course.credit_hours} {t('credits')}
              </span>
            </div>

            <Link
              to={`/student/courses/${course.id}`}
              className="mt-4 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark active:scale-[0.98] transition"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{t('openCourse')}</span>
            </Link>
          </div>
        </div>
        );
      })}
    </div>
  );
}
