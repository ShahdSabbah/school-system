import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { TableSkeleton } from '../../components/TableSkeleton';
import PrintHeader from '../../components/PrintHeader';

// صفحة كشف علامات الطالب والمعدل العام مع إمكانية الطباعة
export default function StudentGradesPage() {
  const { t, lang } = useLanguage();
  const { user } = useAuth();
  const [grades, setGrades] = useState([]);
  const [availableYears, setAvailableYears] = useState([]);
  const [average, setAverage] = useState(null);
  const [semester, setSemester] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/student/my-grades', {
        params: {
          semester: semester || undefined,
          academic_year: academicYear || undefined,
        },
      })
      .then((res) => {
        setGrades(res.data.data || []);
        setAverage(res.data.average);
        if (Array.isArray(res.data.available_years)) {
          setAvailableYears(res.data.available_years);
        }
      })
      .finally(() => setLoading(false));
  }, [semester, academicYear]);

  return (
    <div className="space-y-6">
      <PrintHeader
        title={t('myGrades')}
        subtitle={`${user?.profile?.name || user?.username || ''}${average !== null ? ` | ${t('overallAverage')}: ${average}%` : ''}`}
      />
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-cream-dark bg-white text-sm"
            dir="ltr"
          >
            <option value="">{lang === 'ar' ? 'جميع السنوات' : 'All Years'}</option>
            {availableYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-cream-dark bg-white text-sm"
          >
            <option value="">{t('allSemesters')}</option>
            <option value="Semester 1">{t('semester1')}</option>
            <option value="Semester 2">{t('semester2')}</option>
          </select>

          {average !== null && (
            <div className="px-4 py-2 rounded-lg bg-burgundy/10 text-burgundy text-sm font-semibold tabular-nums">
              {t('overallAverage')}: {average}%
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark active:scale-[0.98] transition"
        >
          <Printer className="w-4 h-4" />
          <span>{t('printTranscript')}</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-cream/80 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
              <tr>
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
                <TableSkeleton rows={4} columns={7} />
              ) : grades.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-espresso-muted">
                    {t('noGradesPublished')}
                  </td>
                </tr>
              ) : (
                grades.map((g) => {
                  const passed = Number(g.total) >= 50;
                  return (
                    <tr key={g.id} className="hover:bg-cream/40">
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-burgundy">{g.course?.course_code}</span>{' '}
                        - {g.course?.course_name}
                      </td>
                      <td className="px-5 py-3.5 text-espresso-muted">
                        {g.semester === 'Semester 1'
                          ? t('semester1')
                          : g.semester === 'Semester 2'
                            ? t('semester2')
                            : g.semester}{' '}
                        <span dir="ltr">{g.academic_year}</span>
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
