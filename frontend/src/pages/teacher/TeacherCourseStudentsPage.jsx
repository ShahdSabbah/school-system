import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import { TableSkeleton } from '../../components/TableSkeleton';

// صفحة عرض طلاب المادة ورصد أو تعديل علاماتهم (Midterm, Practical, Final)
export default function TeacherCourseStudentsPage() {
  const { courseId } = useParams();
  const { t, lang } = useLanguage();
  const toast = useToast();
  const [course, setCourse] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [gradeForm, setGradeForm] = useState({ midterm: '', practical: '', final: '' });
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchRoster = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/teacher/courses/${courseId}/students`);
      setCourse(res.data.course);
      setStudents(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load course roster.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoster();
  }, [courseId]);

  const openGradeModal = (student) => {
    setSelected(student);
    setGradeForm({
      midterm: student.grade?.midterm ?? '',
      practical: student.grade?.practical ?? '',
      final: student.grade?.final ?? '',
    });
    setModalError('');
  };

  const liveTotal =
    (Number(gradeForm.midterm) || 0) +
    (Number(gradeForm.practical) || 0) +
    (Number(gradeForm.final) || 0);

  const handleSaveGrade = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setModalError('');

    try {
      await api.post('/teacher/grades', {
        student_id: selected.student_id,
        course_id: Number(courseId),
        midterm: gradeForm.midterm === '' ? null : Number(gradeForm.midterm),
        practical: gradeForm.practical === '' ? null : Number(gradeForm.practical),
        final: gradeForm.final === '' ? null : Number(gradeForm.final),
        semester: selected.semester,
        academic_year: selected.academic_year,
      });
      setSelected(null);
      toast.success(lang === 'ar' ? 'تم حفظ علامة الطالب بنجاح.' : 'Student grade saved successfully.');
      fetchRoster();
    } catch (err) {
      const errors = err.response?.data?.errors;
      const msg = errors ? Object.values(errors).flat().join(' ') : err.response?.data?.message || 'Failed to save grade.';
      setModalError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/teacher"
          className="inline-flex items-center gap-1.5 text-sm text-burgundy font-medium hover:underline mb-1"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t('backToMyCourses')}</span>
        </Link>
        <h3 className="font-heading text-2xl font-bold text-espresso">
          {course ? `${course.course_code} - ${course.course_name}` : t('courseRoster')}
        </h3>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-cream/80 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 text-start">{t('student')}</th>
                <th className="px-5 py-3 text-start">{t('term')}</th>
                <th className="px-5 py-3 text-center">{t('midterm')}</th>
                <th className="px-5 py-3 text-center">{t('practical')}</th>
                <th className="px-5 py-3 text-center">{t('final')}</th>
                <th className="px-5 py-3 text-center">{t('total')}</th>
                <th className="px-5 py-3 text-end">{t('action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-dark">
              {loading ? (
                <TableSkeleton rows={5} columns={7} />
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-espresso-muted">
                    {t('noEnrolledInCourse')}
                  </td>
                </tr>
              ) : (
                students.map((st) => (
                  <tr key={`${st.student_id}-${st.semester}-${st.academic_year}`} className="hover:bg-cream/40">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-espresso">{st.name}</p>
                      <p className="text-xs text-espresso-muted">{st.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-espresso-muted">
                      {st.semester} {st.academic_year}
                    </td>
                    <td className="px-5 py-3.5 text-center tabular-nums">{st.grade?.midterm ?? '-'}</td>
                    <td className="px-5 py-3.5 text-center tabular-nums">{st.grade?.practical ?? '-'}</td>
                    <td className="px-5 py-3.5 text-center tabular-nums">{st.grade?.final ?? '-'}</td>
                    <td className="px-5 py-3.5 text-center font-bold text-burgundy tabular-nums">
                      {st.grade?.total ?? '-'}
                    </td>
                    <td className="px-5 py-3.5 text-end">
                      <button
                        type="button"
                        onClick={() => openGradeModal(st)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark active:scale-[0.98] transition"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{st.grade ? t('editGrade') : t('addGrade')}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${t('grades')}: ${selected.name}` : t('grades')}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveGrade} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {modalError}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">{t('midterm')}</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={gradeForm.midterm}
                onChange={(e) => setGradeForm({ ...gradeForm, midterm: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t('practical')}</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={gradeForm.practical}
                onChange={(e) => setGradeForm({ ...gradeForm, practical: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t('final')}</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={gradeForm.final}
                onChange={(e) => setGradeForm({ ...gradeForm, final: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark text-sm tabular-nums"
              />
            </div>
          </div>

          <div
            className={`p-3 rounded-lg border flex items-center justify-between text-sm font-semibold tabular-nums ${
              liveTotal > 100
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-cream border-cream-dark text-espresso'
            }`}
          >
            <span>{t('calculatedTotal')}</span>
            <span>{liveTotal.toFixed(2)} / 100</span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="px-4 py-2 rounded-lg border border-cream-dark text-sm text-espresso-muted hover:bg-cream"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={saving || liveTotal > 100}
              className="px-5 py-2 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark disabled:opacity-60"
            >
              {saving ? t('saving') : t('saveGrade')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
