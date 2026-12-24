import { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, XCircle } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { CardsSkeleton, TableSkeleton } from '../../components/TableSkeleton';

// صفحة سجل الحضور والغياب الخاص بالطالب مع نسبة الحضور الكلية
export default function StudentAttendancePage() {
  const { t } = useLanguage();
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/student/my-attendance')
      .then((res) => {
        setSummary(res.data.summary);
        setRecords(res.data.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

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
                <p className="text-[11px] uppercase font-semibold text-espresso-muted">
                  {t('present')}
                </p>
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
                <p className="text-[11px] uppercase font-semibold text-espresso-muted">
                  {t('absent')}
                </p>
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
                <p className="text-[11px] uppercase font-semibold text-espresso-muted">
                  {t('late')}
                </p>
                <p className="font-heading text-xl font-bold text-espresso tabular-nums">
                  {summary.late_count}
                </p>
              </div>
            </div>
          </div>
        )
      )}

      <div className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-cream/80 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 text-start">{t('date')}</th>
                <th className="px-5 py-3 text-start">{t('course')}</th>
                <th className="px-5 py-3 text-center">{t('status')}</th>
                <th className="px-5 py-3 text-start">{t('notes')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-dark">
              {loading ? (
                <TableSkeleton rows={4} columns={4} />
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-espresso-muted">
                    {t('noAttendanceRecords')}
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} className="hover:bg-cream/40">
                    <td className="px-5 py-3.5 tabular-nums font-medium">
                      {r.attendance_date?.slice(0, 10)}
                    </td>
                    <td className="px-5 py-3.5" dir="ltr">
                      <span className="font-semibold text-burgundy">{r.course?.course_code}</span>{' '}
                      - {r.course?.course_name}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${badgeStyles[r.status] || ''}`}>
                        {t(r.status)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-espresso-muted">{r.notes || '-'}</td>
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
