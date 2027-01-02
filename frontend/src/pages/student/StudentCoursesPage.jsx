import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, GraduationCap } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { CardsSkeleton } from '../../components/TableSkeleton';

// صفحة المواد المسجل بها الطالب ببطاقات متساوية الحجم ومتناسقة في الاتجاهين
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
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
      {courses.map((course) => {
        const isDisabled = course.status === 'disabled';
        return (
          <div
            key={`${course.id}-${course.semester}-${course.academic_year}`}
            className={`h-full bg-white rounded-xl border shadow-xs overflow-hidden flex flex-col transition ${
              isDisabled
                ? 'border-red-200 bg-red-50/10'
                : 'border-cream-dark hover:border-burgundy/30 hover:shadow-sm'
            }`}
          >
            <div className={`h-1 shrink-0 ${isDisabled ? 'bg-red-500' : 'bg-burgundy'}`} />
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2 min-h-[24px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="px-2.5 py-0.5 rounded-md bg-burgundy/10 text-burgundy text-xs font-bold shrink-0"
                    dir="ltr"
                  >
                    {course.course_code}
                  </span>
                  {isDisabled && (
                    <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10px] font-bold shrink-0">
                      {lang === 'ar' ? 'معطلة' : 'Disabled'}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-espresso-muted shrink-0" dir="ltr">
                  {course.semester} {course.academic_year}
                </span>
              </div>

              <h3 className="font-heading text-lg font-bold text-espresso mt-3 line-clamp-1" dir="ltr">
                {course.course_name}
              </h3>

              <p
                className="text-xs text-espresso-muted leading-relaxed mt-1.5 line-clamp-2 min-h-[2.5rem]"
                dir="ltr"
              >
                {course.description || t('noDescription')}
              </p>

              <div className="mt-auto pt-4">
                <div className="flex items-center justify-between text-xs text-espresso-muted pt-3 border-t border-cream-dark">
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <GraduationCap className="w-4 h-4 text-burgundy shrink-0" />
                    <span className="truncate">{course.teacher?.name || t('unassigned')}</span>
                  </span>
                  <span className="tabular-nums shrink-0">
                    {course.credit_hours} {t('credits')}
                  </span>
                </div>

                <Link
                  to={`/student/courses/${course.id}`}
                  className="mt-3.5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark active:scale-[0.98] transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{t('openCourse')}</span>
                </Link>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
