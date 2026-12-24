import { useEffect, useState } from 'react';
import { Award, BookOpen, ClipboardList, FileText, GraduationCap, TrendingUp, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { CardsSkeleton } from '../../components/TableSkeleton';

// الصفحة الرئيسية للوحة تحكم المدير مع بطاقات الإحصائيات ورسوم بيانية تفاعلية
export default function AdminOverview() {
  const { t } = useLanguage();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/reports/summary')
      .then((res) => setSummary(res.data.data))
      .catch(() => setError('Failed to load dashboard summary.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-8">
        <CardsSkeleton count={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
        {error}
      </div>
    );
  }

  const statCards = [
    { label: t('totalStudents'), value: summary.total_students, sub: `${summary.active_students} ${t('activeCount')}`, icon: Users, accent: 'bg-burgundy/10 text-burgundy' },
    { label: t('teachers'), value: summary.total_teachers, sub: t('facultyMembers'), icon: GraduationCap, accent: 'bg-gold-light/70 text-burgundy-dark' },
    { label: t('courses'), value: summary.total_courses, sub: `${summary.total_enrollments} ${t('enrollmentsCount')}`, icon: BookOpen, accent: 'bg-burgundy/10 text-burgundy' },
    { label: t('materials'), value: summary.total_materials, sub: t('uploadedFiles'), icon: FileText, accent: 'bg-gold-light/70 text-burgundy-dark' },
    { label: t('averageGrade'), value: `${summary.average_grade}%`, sub: t('overallAverage'), icon: TrendingUp, accent: 'bg-burgundy/10 text-burgundy' },
    { label: t('passRate'), value: `${summary.pass_rate}%`, sub: '>= 50%', icon: Award, accent: 'bg-gold-light/70 text-burgundy-dark' },
  ];

  const passFailData = [
    { name: t('passed'), value: summary.passed_count || 0 },
    { name: t('failed'), value: summary.failed_count || 0 },
  ];
  const hasGradesData = (summary.passed_count || 0) + (summary.failed_count || 0) > 0;
  const PIE_COLORS = ['#581828', '#c99aa5'];

  return (
    <div className="space-y-8">
      {/* بطاقات المؤشرات الرئيسية بتناغم لوني موحد */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-xl border border-cream-dark p-5 shadow-xs flex items-center gap-4 hover:border-burgundy/25 hover:shadow-sm transition"
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${card.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-espresso-muted">
                  {card.label}
                </p>
                <p className="font-heading text-2xl font-bold text-espresso mt-0.5 tabular-nums">
                  {card.value}
                </p>
                <p className="text-xs text-espresso-muted/80">{card.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* قسم الرسوم البيانية التفاعلية عبر Recharts */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* عدد الطلاب لكل مادة */}
        <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-5">
          <h3 className="font-heading text-base font-bold text-espresso mb-4">
            {t('studentsPerCourse')}
          </h3>
          <div className="h-60" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.courses_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6dde0" />
                <XAxis dataKey="course_code" tick={{ fontSize: 12, fill: '#65585e' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#65585e' }} />
                <Tooltip />
                <Bar dataKey="students_count" name={t('students')} fill="#581828" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* توزيع العلامات */}
        <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-5">
          <h3 className="font-heading text-base font-bold text-espresso mb-4">
            {t('gradeDistribution')}
          </h3>
          <div className="h-60" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.grade_distribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6dde0" />
                <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#65585e' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#65585e' }} />
                <Tooltip />
                <Bar dataKey="count" name={t('students')} fill="#c99aa5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* نسبة النجاح والرسوب */}
        <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-5">
          <h3 className="font-heading text-base font-bold text-espresso mb-4">
            {t('passFailRatio')}
          </h3>
          <div className="h-60 flex items-center justify-center" dir="ltr">
            {hasGradesData ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={passFailData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {passFailData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-espresso-muted">{t('noGradesChart')}</p>
            )}
          </div>
        </div>
      </div>

      {/* جدول ملخص المواد الدراسية */}
      <div className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-cream-dark flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-burgundy" />
          <h3 className="font-heading text-lg font-bold text-espresso">{t('coursesBreakdown')}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-cream/80 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3 text-start">{t('code')}</th>
                <th className="px-6 py-3 text-start">{t('courseName')}</th>
                <th className="px-6 py-3 text-start">{t('teacher')}</th>
                <th className="px-6 py-3 text-center">{t('enrolledStudents')}</th>
                <th className="px-6 py-3 text-center">{t('averageGrade')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-dark">
              {summary.courses_breakdown.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-espresso-muted">
                    {t('noCoursesYet')}
                  </td>
                </tr>
              ) : (
                summary.courses_breakdown.map((course) => (
                  <tr key={course.id} className="hover:bg-cream/40 transition">
                    <td className="px-6 py-3.5 font-semibold text-burgundy">{course.course_code}</td>
                    <td className="px-6 py-3.5 font-medium text-espresso">{course.course_name}</td>
                    <td className="px-6 py-3.5 text-espresso-muted">
                      {course.teacher_name || t('unassigned')}
                    </td>
                    <td className="px-6 py-3.5 text-center tabular-nums">{course.students_count}</td>
                    <td className="px-6 py-3.5 text-center font-semibold tabular-nums">
                      {course.average_grade !== null ? `${course.average_grade}%` : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
