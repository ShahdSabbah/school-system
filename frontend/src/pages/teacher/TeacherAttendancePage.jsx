import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarCheck, Save } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { TableSkeleton } from '../../components/TableSkeleton';

// صفحة تسجيل الحضور والغياب اليومي لطلاب المادة من قبل المعلم
export default function TeacherAttendancePage() {
  const { courseId } = useParams();
  const { t } = useLanguage();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [course, setCourse] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const fetchAttendance = async (targetDate = date) => {
    setLoading(true);
    setStatus({ type: '', text: '' });
    try {
      const res = await api.get(`/teacher/courses/${courseId}/attendance`, {
        params: { date: targetDate },
      });
      setCourse(res.data.course);
      setRecords(res.data.data || []);
    } catch (err) {
      setStatus({ type: 'error', text: err.response?.data?.message || 'Failed to load attendance.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance(date);
  }, [courseId, date]);

  const updateRow = (studentId, field, value) => {
    setRecords((prev) =>
      prev.map((row) => (row.student_id === studentId ? { ...row, [field]: value } : row))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setStatus({ type: '', text: '' });
    try {
      await api.post(`/teacher/courses/${courseId}/attendance`, {
        attendance_date: date,
        records: records.map((r) => ({
          student_id: r.student_id,
          status: r.status,
          notes: r.notes || null,
        })),
      });
      setStatus({ type: 'success', text: t('attendanceSaved') });
    } catch (err) {
      setStatus({ type: 'error', text: err.response?.data?.message || 'Failed to save attendance.' });
    } finally {
      setSaving(false);
    }
  };

  const statusStyles = {
    present: 'bg-emerald-600 text-white border-emerald-600',
    absent: 'bg-red-600 text-white border-red-600',
    late: 'bg-amber-500 text-white border-amber-500',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Link
            to="/teacher"
            className="inline-flex items-center gap-1.5 text-sm text-burgundy font-medium hover:underline mb-1"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{t('backToMyCourses')}</span>
          </Link>
          <h3 className="font-heading text-2xl font-bold text-espresso flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-burgundy" />
            <span>{course ? `${course.course_code} - ${t('attendance')}` : t('attendance')}</span>
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase text-espresso-muted mb-1">
              {t('date')}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 rounded-lg border border-cream-dark bg-white text-sm tabular-nums"
            />
          </div>

          <button
            type="button"
            disabled={saving || records.length === 0}
            onClick={handleSave}
            className="self-end inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark active:scale-[0.98] disabled:opacity-60 transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? t('saving') : t('saveAttendance')}</span>
          </button>
        </div>
      </div>

      {status.text && (
        <div
          className={`p-3.5 rounded-xl border text-sm ${
            status.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {status.text}
        </div>
      )}

      <div className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-cream/80 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 text-start">{t('student')}</th>
                <th className="px-5 py-3 text-center">{t('status')}</th>
                <th className="px-5 py-3 text-start">{t('notes')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-dark">
              {loading ? (
                <TableSkeleton rows={5} columns={3} />
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-10 text-center text-espresso-muted">
                    {t('noEnrolledInCourse')}
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr key={row.student_id} className="hover:bg-cream/40">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-espresso">{row.name}</p>
                      <p className="text-xs text-espresso-muted">{row.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-center gap-1.5">
                        {['present', 'absent', 'late'].map((option) => (
                          <button
                            key={option}
                            type="button"
                            onClick={() => updateRow(row.student_id, 'status', option)}
                            className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                              row.status === option
                                ? statusStyles[option]
                                : 'bg-white border-cream-dark text-espresso-muted hover:border-burgundy/40'
                            }`}
                          >
                            {t(option)}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <input
                        type="text"
                        placeholder={t('notesPlaceholder')}
                        value={row.notes}
                        onChange={(e) => updateRow(row.student_id, 'notes', e.target.value)}
                        className="w-full max-w-xs px-3 py-1.5 rounded-lg border border-cream-dark text-xs"
                      />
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
