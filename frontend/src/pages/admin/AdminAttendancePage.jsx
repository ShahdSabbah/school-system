import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, ChevronDown, Clock, XCircle } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { CardsSkeleton } from '../../components/TableSkeleton';

// صفحة تقارير الحضور والغياب للمدير مجمعة حسب المادة (Accordion) مع الفلاتر
export default function AdminAttendancePage() {
  const { t, lang } = useLanguage();
  const [courses, setCourses] = useState([]);
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filters, setFilters] = useState({ course_id: '', date: '', status: '' });
  const [loading, setLoading] = useState(true);
  const [expandedCourseIds, setExpandedCourseIds] = useState({});

  useEffect(() => {
    api.get('/admin/courses', { params: { per_page: 200 } }).then((res) => setCourses(res.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/reports/attendance', {
        params: {
          course_id: filters.course_id || undefined,
          date: filters.date || undefined,
          status: filters.status || undefined,
        },
      })
      .then((res) => {
        setSummary(res.data.summary);
        setRecords(res.data.data || []);
      })
      .finally(() => setLoading(false));
  }, [filters.course_id, filters.date, filters.status]);

  // تجميع سجلات الحضور حسب المادة وحساب نسبة الحضور والعدادات لكل مادة
  const groupedByCourse = useMemo(() => {
    const map = new Map();

    records.forEach((r) => {
      const courseId = r.course?.id ?? 'unknown';
      if (!map.has(courseId)) {
        map.set(courseId, {
          courseId,
          courseCode: r.course?.course_code || '-',
          courseName: r.course?.course_name || '-',
          present: 0,
          absent: 0,
          late: 0,
          rows: [],
        });
      }
      const group = map.get(courseId);
      group.rows.push(r);
      if (r.status === 'present') group.present += 1;
      else if (r.status === 'absent') group.absent += 1;
      else if (r.status === 'late') group.late += 1;
    });

    return Array.from(map.values())
      .map((g) => {
        const total = g.rows.length;
        const rate = total > 0 ? Math.round(((g.present + g.late) / total) * 100) : 0;
        return { ...g, total, rate };
      })
      .sort((a, b) => a.courseCode.localeCompare(b.courseCode));
  }, [records]);

  // فتح أول مادة تلقائياً (أو كل المواد عند اختيار مادة واحدة من الفلتر)
  useEffect(() => {
    if (groupedByCourse.length === 0) return;
    if (filters.course_id) {
      const next = {};
      groupedByCourse.forEach((g) => {
        next[g.courseId] = true;
      });
      setExpandedCourseIds(next);
    } else {
      setExpandedCourseIds({ [groupedByCourse[0].courseId]: true });
    }
  }, [groupedByCourse.length, filters.course_id]);

  const toggleGroup = (courseId) => {
    setExpandedCourseIds((prev) => ({ ...prev, [courseId]: !prev[courseId] }));
  };

  const badgeStyles = {
    present: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    absent: 'bg-red-50 text-red-700 border border-red-200',
    late: 'bg-amber-50 text-amber-700 border border-amber-200',
  };

  return (
    <div className="space-y-6">
      {loading ? (
        <CardsSkeleton count={4} />
      ) : (
        summary && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-cream-dark p-4 flex items-center gap-3 shadow-xs">
              <div className="w-10 h-10 rounded-lg bg-burgundy/10 text-burgundy flex items-center justify-center">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] uppercase font-semibold text-espresso-muted">
                  {t('attendanceRate')}
                </p>
                <p className="font-heading text-xl font-bold text-espresso tabular-nums">
                  {summary.attendance_rate}%
                </p>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-cream-dark p-4 flex items-center gap-3 shadow-xs">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] uppercase font-semibold text-espresso-muted">{t('present')}</p>
                <p className="font-heading text-xl font-bold text-espresso tabular-nums">
                  {summary.present_count}
                </p>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-cream-dark p-4 flex items-center gap-3 shadow-xs">
              <div className="w-10 h-10 rounded-lg bg-red-50 text-red-700 flex items-center justify-center">
                <XCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] uppercase font-semibold text-espresso-muted">{t('absent')}</p>
                <p className="font-heading text-xl font-bold text-espresso tabular-nums">
                  {summary.absent_count}
                </p>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-cream-dark p-4 flex items-center gap-3 shadow-xs">
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] uppercase font-semibold text-espresso-muted">{t('late')}</p>
                <p className="font-heading text-xl font-bold text-espresso tabular-nums">
                  {summary.late_count}
                </p>
              </div>
            </div>
          </div>
        )
      )}

      <div className="bg-white rounded-xl border border-cream-dark p-4 shadow-xs flex flex-wrap gap-3">
        <div>
          <label className="block text-xs font-medium text-espresso-muted mb-1">{t('course')}</label>
          <select
            value={filters.course_id}
            onChange={(e) => setFilters({ ...filters, course_id: e.target.value })}
            className="px-3 py-2 rounded-lg border border-cream-dark bg-white text-sm"
          >
            <option value="">{t('allCourses')}</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.course_code} - {c.course_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-espresso-muted mb-1">{t('date')}</label>
          <input
            type="date"
            value={filters.date}
            onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            className="px-3 py-2 rounded-lg border border-cream-dark text-sm tabular-nums"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-espresso-muted mb-1">{t('status')}</label>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-3 py-2 rounded-lg border border-cream-dark bg-white text-sm"
          >
            <option value="">{t('allStatuses')}</option>
            <option value="present">{t('present')}</option>
            <option value="absent">{t('absent')}</option>
            <option value="late">{t('late')}</option>
          </select>
        </div>
      </div>

      {/* بطاقات الحضور مجمعة حسب المادة وقابلة للطي */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-20 rounded-xl bg-cream-dark/60" />
          <div className="h-20 rounded-xl bg-cream-dark/60" />
        </div>
      ) : groupedByCourse.length === 0 ? (
        <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-10 text-center text-espresso-muted text-sm">
          {t('noAttendanceRecords')}
        </div>
      ) : (
        <div className="space-y-3">
          {groupedByCourse.map((group) => {
            const isOpen = Boolean(expandedCourseIds[group.courseId]);
            return (
              <div
                key={group.courseId}
                className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleGroup(group.courseId)}
                  className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-cream/40 transition cursor-pointer text-start"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="px-2.5 py-1 rounded-md bg-burgundy/10 text-burgundy text-xs font-bold shrink-0" dir="ltr">
                      {group.courseCode}
                    </span>
                    <div className="min-w-0">
                      <p className="font-heading text-base font-bold text-espresso truncate" dir="ltr">
                        {group.courseName}
                      </p>
                      <p className="text-xs text-espresso-muted tabular-nums">
                        {group.total} {lang === 'ar' ? 'سجل' : 'records'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <span className="px-2.5 py-1 rounded-full bg-burgundy text-white text-xs font-bold tabular-nums">
                      {group.rate}%
                    </span>
                    <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
                      {t('present')}: {group.present}
                    </span>
                    <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200 tabular-nums">
                      {t('absent')}: {group.absent}
                    </span>
                    <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 tabular-nums">
                      {t('late')}: {group.late}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-espresso-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-cream-dark overflow-x-auto">
                    <table className="w-full text-sm text-start">
                      <thead className="bg-cream/60 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
                        <tr>
                          <th className="px-5 py-2.5 text-start">{t('date')}</th>
                          <th className="px-5 py-2.5 text-start">{t('student')}</th>
                          <th className="px-5 py-2.5 text-center">{t('status')}</th>
                          <th className="px-5 py-2.5 text-start">{t('notes')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cream-dark">
                        {group.rows.map((r) => (
                          <tr key={r.id} className="hover:bg-cream/30">
                            <td className="px-5 py-3 tabular-nums" dir="ltr">
                              {r.attendance_date?.slice(0, 10)}
                            </td>
                            <td className="px-5 py-3 font-medium text-espresso">{r.student?.name}</td>
                            <td className="px-5 py-3 text-center">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${badgeStyles[r.status] || ''}`}
                              >
                                {t(r.status)}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-espresso-muted">{r.notes || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
