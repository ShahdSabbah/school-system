import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton } from '../../components/TableSkeleton';
import PrintHeader from '../../components/PrintHeader';

// صفحة تقارير العلامات مع الفلترة وتصدير CSV / Excel والطباعة
export default function ReportsPage() {
  const { t, lang } = useLanguage();
  const toast = useToast();
  const [grades, setGrades] = useState([]);
  const [courses, setCourses] = useState([]);
  const [filters, setFilters] = useState({ course_id: '', semester: '', academic_year: '' });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    api
      .get('/admin/courses', { params: { per_page: 200 } })
      .then((res) => setCourses(res.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .get('/admin/reports/grades', {
        params: {
          course_id: filters.course_id || undefined,
          semester: filters.semester || undefined,
          academic_year: filters.academic_year || undefined,
        },
      })
      .then((res) => setGrades(res.data.data || []))
      .finally(() => setLoading(false));
  }, [filters.course_id, filters.semester, filters.academic_year]);

  // تصدير التقرير المفلتر كملف CSV عبر Axios لإرفاق توكن المصادقة
  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get('/admin/reports/grades/export', {
        params: {
          course_id: filters.course_id || undefined,
          semester: filters.semester || undefined,
          academic_year: filters.academic_year || undefined,
        },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'grades_report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(lang === 'ar' ? 'تم تصدير التقرير بنجاح.' : 'CSV report exported successfully.');
    } catch {
      toast.error(lang === 'ar' ? 'فشل تصدير ملف التقرير.' : 'Failed to export CSV report.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PrintHeader
        title={t('academicGradesReport')}
        subtitle={`${t('totalRecords')}: ${grades.length}`}
      />
      <div className="no-print bg-white rounded-xl border border-cream-dark p-5 shadow-xs flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap gap-3">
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
            <label className="block text-xs font-medium text-espresso-muted mb-1">{t('semester')}</label>
            <select
              value={filters.semester}
              onChange={(e) => setFilters({ ...filters, semester: e.target.value })}
              className="px-3 py-2 rounded-lg border border-cream-dark bg-white text-sm"
            >
              <option value="">{t('allSemesters')}</option>
              <option value="Fall">{t('fall')}</option>
              <option value="Spring">{t('spring')}</option>
              <option value="Summer">{t('summer')}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-espresso-muted mb-1">{t('academicYear')}</label>
            <input
              type="text"
              placeholder="2025/2026"
              value={filters.academic_year}
              onChange={(e) => setFilters({ ...filters, academic_year: e.target.value })}
              className="px-3 py-2 rounded-lg border border-cream-dark text-sm w-36"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-cream-dark text-espresso text-sm font-semibold hover:border-burgundy/40 hover:text-burgundy disabled:opacity-60 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? t('exporting') : t('exportCsv')}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark active:scale-[0.98] transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{t('printReport')}</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-cream-dark">
          <h3 className="font-heading text-lg font-bold text-espresso">{t('academicGradesReport')}</h3>
          <p className="text-xs text-espresso-muted">
            {t('totalRecords')}: {grades.length}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-cream/80 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 text-start">{t('student')}</th>
                <th className="px-5 py-3 text-start">{t('course')}</th>
                <th className="px-5 py-3 text-start">{t('term')}</th>
                <th className="px-5 py-3 text-center">{t('midterm')}</th>
                <th className="px-5 py-3 text-center">{t('practical')}</th>
                <th className="px-5 py-3 text-center">{t('final')}</th>
                <th className="px-5 py-3 text-center">{t('total')}</th>
                <th className="px-5 py-3 text-center">{t('result')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-dark">
              {loading ? (
                <TableSkeleton rows={5} columns={8} />
              ) : grades.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-espresso-muted">
                    {t('noGradeRecords')}
                  </td>
                </tr>
              ) : (
                grades.map((g) => {
                  const passed = Number(g.total) >= 50;
                  return (
                    <tr key={g.id} className="hover:bg-cream/40">
                      <td className="px-5 py-3.5 font-medium text-espresso">{g.student?.name}</td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-burgundy">{g.course?.course_code}</span>{' '}
                        - {g.course?.course_name}
                      </td>
                      <td className="px-5 py-3.5 text-espresso-muted">
                        {g.semester} {g.academic_year}
                      </td>
                      <td className="px-5 py-3.5 text-center tabular-nums">{g.midterm ?? '-'}</td>
                      <td className="px-5 py-3.5 text-center tabular-nums">{g.practical ?? '-'}</td>
                      <td className="px-5 py-3.5 text-center tabular-nums">{g.final ?? '-'}</td>
                      <td className="px-5 py-3.5 text-center font-bold text-espresso tabular-nums">
                        {g.total ?? '-'}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        {g.total !== null ? (
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              passed
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                          >
                            {passed ? t('pass') : t('fail')}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
