import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { TableSkeleton } from '../../components/TableSkeleton';

// صفحة تسجيل الطلاب في المواد وإلغاء التسجيل
export default function EnrollmentsPage() {
  const { t } = useLanguage();
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    student_id: '',
    course_id: '',
    semester: 'Fall',
    academic_year: '2025/2026',
  });
  const [status, setStatus] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [enRes, stRes, coRes] = await Promise.all([
        api.get('/admin/enrollments'),
        api.get('/admin/students', { params: { page: 1 } }),
        api.get('/admin/courses'),
      ]);
      setEnrollments(enRes.data.data || []);
      setStudents(stRes.data.data || []);
      setCourses(coRes.data.data || []);
    } catch {
      setStatus({ type: 'error', text: 'Failed to load enrollments data.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleEnroll = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus({ type: '', text: '' });

    try {
      await api.post('/admin/enrollments', {
        student_id: Number(form.student_id),
        course_id: Number(form.course_id),
        semester: form.semester,
        academic_year: form.academic_year,
      });
      setStatus({ type: 'success', text: t('studentEnrolledSuccess') });
      setForm({ ...form, student_id: '', course_id: '' });
      fetchData();
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.response?.data?.message || 'Failed to enroll student.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this enrollment?')) return;
    try {
      await api.delete(`/admin/enrollments/${id}`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove enrollment.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-6">
        <h3 className="font-heading text-lg font-bold text-espresso mb-4">{t('enrollStudentInCourse')}</h3>

        {status.text && (
          <div
            className={`mb-4 p-3 rounded-lg text-sm border ${
              status.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {status.text}
          </div>
        )}

        <form onSubmit={handleEnroll} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-espresso-muted mb-1">{t('student')}</label>
            <select
              required
              value={form.student_id}
              onChange={(e) => setForm({ ...form, student_id: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-cream-dark bg-white text-sm"
            >
              <option value="">{t('selectStudent')}</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-espresso-muted mb-1">{t('course')}</label>
            <select
              required
              value={form.course_id}
              onChange={(e) => setForm({ ...form, course_id: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-cream-dark bg-white text-sm"
            >
              <option value="">{t('selectCourse')}</option>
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
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-cream-dark bg-white text-sm"
            >
              <option value="Fall">{t('fall')}</option>
              <option value="Spring">{t('spring')}</option>
              <option value="Summer">{t('summer')}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-espresso-muted mb-1">{t('academicYear')}</label>
            <input
              type="text"
              required
              value={form.academic_year}
              onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-cream-dark text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark active:scale-[0.98] disabled:opacity-60 transition"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? t('enrolling') : t('enroll')}</span>
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-cream/80 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 text-start">{t('student')}</th>
                <th className="px-5 py-3 text-start">{t('course')}</th>
                <th className="px-5 py-3 text-start">{t('semester')}</th>
                <th className="px-5 py-3 text-start">{t('academicYear')}</th>
                <th className="px-5 py-3 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-dark">
              {loading ? (
                <TableSkeleton rows={5} columns={5} />
              ) : enrollments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-espresso-muted">
                    {t('noEnrollmentsFound')}
                  </td>
                </tr>
              ) : (
                enrollments.map((item) => (
                  <tr key={item.id} className="hover:bg-cream/40">
                    <td className="px-5 py-3.5 font-medium text-espresso">
                      {item.student?.name}
                      <p className="text-xs text-espresso-muted">{item.student?.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-semibold text-burgundy">{item.course?.course_code}</span>{' '}
                      - {item.course?.course_name}
                    </td>
                    <td className="px-5 py-3.5">{item.semester}</td>
                    <td className="px-5 py-3.5 tabular-nums">{item.academic_year}</td>
                    <td className="px-5 py-3.5 text-end">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition"
                        title={t('delete')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
