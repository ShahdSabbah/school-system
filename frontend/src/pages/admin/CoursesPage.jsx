import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, UserCheck } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import Modal from '../../components/Modal';
import { TableSkeleton } from '../../components/TableSkeleton';

const emptyForm = {
  course_code: '',
  course_name: '',
  description: '',
  credit_hours: 3,
  teacher_id: '',
};

// صفحة إدارة المواد الدراسية وتعيين المعلمين
export default function CoursesPage() {
  const { t } = useLanguage();
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchData = async (query = search) => {
    setLoading(true);
    try {
      const [coursesRes, teachersRes] = await Promise.all([
        api.get('/admin/courses', { params: { search: query || undefined } }),
        api.get('/admin/teachers', { params: { page: 1 } }),
      ]);
      setCourses(coursesRes.data.data || []);
      setTeachers(teachersRes.data.data || []);
    } catch {
      setError('Failed to load courses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchData(search);
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (course) => {
    setEditing(course);
    setForm({
      course_code: course.course_code || '',
      course_name: course.course_name || '',
      description: course.description || '',
      credit_hours: course.credit_hours || 3,
      teacher_id: course.teacher_id || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = {
        ...form,
        credit_hours: Number(form.credit_hours),
        teacher_id: form.teacher_id ? Number(form.teacher_id) : null,
      };

      if (editing) {
        await api.put(`/admin/courses/${editing.id}`, payload);
      } else {
        await api.post('/admin/courses', payload);
      }

      setModalOpen(false);
      fetchData(search);
    } catch (err) {
      const errors = err.response?.data?.errors;
      setError(errors ? Object.values(errors).flat().join(' ') : err.response?.data?.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleAssignTeacher = async (courseId, teacherId) => {
    try {
      await api.patch(`/admin/courses/${courseId}/assign-teacher`, {
        teacher_id: teacherId ? Number(teacherId) : null,
      });
      fetchData(search);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to assign teacher.');
    }
  };

  const handleDelete = async (course) => {
    if (!window.confirm(`Delete course "${course.course_name}"?`)) return;
    try {
      await api.delete(`/admin/courses/${course.id}`);
      fetchData(search);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete course.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <form onSubmit={handleSearch} className="flex items-center gap-2 w-full sm:max-w-sm">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-espresso-muted absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={t('searchCoursesPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full ps-9 pe-3 py-2 rounded-lg border border-cream-dark bg-white text-sm focus:outline-none focus:ring-2 focus:ring-burgundy/30"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-white border border-cream-dark text-espresso text-sm font-medium hover:border-burgundy/40 hover:text-burgundy transition"
          >
            {t('search')}
          </button>
        </form>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark active:scale-[0.98] transition shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{t('addCourse')}</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-cream/80 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 text-start">{t('code')}</th>
                <th className="px-5 py-3 text-start">{t('courseName')}</th>
                <th className="px-5 py-3 text-center">{t('credits')}</th>
                <th className="px-5 py-3 text-start">{t('assignedTeacher')}</th>
                <th className="px-5 py-3 text-center">{t('students')}</th>
                <th className="px-5 py-3 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-dark">
              {loading ? (
                <TableSkeleton rows={4} columns={6} />
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-espresso-muted">
                    {t('noCoursesFound')}
                  </td>
                </tr>
              ) : (
                courses.map((c) => (
                  <tr key={c.id} className="hover:bg-cream/40">
                    <td className="px-5 py-3.5 font-semibold text-burgundy">{c.course_code}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-espresso">{c.course_name}</p>
                      {c.description && (
                        <p className="text-xs text-espresso-muted truncate max-w-xs">{c.description}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-center tabular-nums">{c.credit_hours}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <UserCheck className="w-4 h-4 text-burgundy shrink-0" />
                        <select
                          value={c.teacher_id || ''}
                          onChange={(e) => handleAssignTeacher(c.id, e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg border border-cream-dark bg-white text-xs focus:outline-none focus:ring-2 focus:ring-burgundy/30"
                        >
                          <option value="">{t('unassigned')}</option>
                          {teachers.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-center tabular-nums">{c.students_count ?? 0}</td>
                    <td className="px-5 py-3.5 text-end space-x-1">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="p-1.5 rounded-lg text-burgundy hover:bg-burgundy/10 transition"
                        title={t('edit')}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('editCourse') : t('addNewCourse')}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t('courseCode')}</label>
              <input
                type="text"
                required
                placeholder="CS101"
                value={form.course_code}
                onChange={(e) => setForm({ ...form, course_code: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('creditHours')}</label>
              <input
                type="number"
                required
                min={1}
                max={12}
                value={form.credit_hours}
                onChange={(e) => setForm({ ...form, credit_hours: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t('courseName')}</label>
            <input
              type="text"
              required
              value={form.course_name}
              onChange={(e) => setForm({ ...form, course_name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t('assignedTeacher')}</label>
            <select
              value={form.teacher_id}
              onChange={(e) => setForm({ ...form, teacher_id: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-cream-dark bg-white focus:outline-none focus:ring-2 focus:ring-burgundy/30"
            >
              <option value="">{t('unassigned')}</option>
              {teachers.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.specialization || 'General'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t('description')}</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-cream-dark">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-cream-dark text-sm text-espresso-muted hover:bg-cream"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark disabled:opacity-60"
            >
              {saving ? t('saving') : editing ? t('saveChanges') : t('createCourse')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
