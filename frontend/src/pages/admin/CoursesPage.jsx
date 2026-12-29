import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, UserCheck } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import Modal from '../../components/Modal';
import { TableSkeleton } from '../../components/TableSkeleton';

const emptyForm = {
  course_code: '',
  course_name: '',
  description: '',
  credit_hours: 3,
  teacher_id: '',
  status: 'active',
};

// صفحة إدارة المواد الدراسية وتعيين المعلمين والتحكم بحالة المادة
export default function CoursesPage() {
  const { t, lang } = useLanguage();
  const toast = useToast();
  const confirm = useConfirm();
  const [courses, setCourses] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [teachers, setTeachers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchData = async (targetPage = page, query = search) => {
    setLoading(true);
    try {
      const [coursesRes, teachersRes] = await Promise.all([
        api.get('/admin/courses', { params: { page: targetPage, search: query || undefined } }),
        api.get('/admin/teachers', { params: { per_page: 200 } }),
      ]);
      setCourses(coursesRes.data.data || []);
      setMeta(coursesRes.data.meta || null);
      setTeachers(teachersRes.data.data || []);
    } catch {
      toast.error('Failed to load courses.');
    } finally {
      setLoading(false);
    }
  };

  // بحث فوري عند الكتابة مع تأخير بسيط (Debounce) لتقليل الطلبات على السيرفر
  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchData(page, search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [page, search]);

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
      status: course.status || 'active',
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
        toast.success(lang === 'ar' ? 'تم تحديث بيانات المادة بنجاح.' : 'Course updated successfully.');
      } else {
        await api.post('/admin/courses', payload);
        toast.success(lang === 'ar' ? 'تم إنشاء المادة بنجاح.' : 'Course created successfully.');
      }

      setModalOpen(false);
      fetchData(search);
    } catch (err) {
      const errors = err.response?.data?.errors;
      const msg = errors ? Object.values(errors).flat().join(' ') : err.response?.data?.message || 'Save failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleAssignTeacher = async (courseId, teacherId) => {
    try {
      await api.patch(`/admin/courses/${courseId}/assign-teacher`, {
        teacher_id: teacherId ? Number(teacherId) : null,
      });
      toast.success(lang === 'ar' ? 'تم تحديث المعلم المسؤول.' : 'Teacher assignment updated.');
      fetchData(search);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign teacher.');
    }
  };

  const handleStatusChange = async (course, newStatus) => {
    try {
      await api.put(`/admin/courses/${course.id}`, { status: newStatus });
      if (newStatus === 'disabled') {
        toast.warning(
          lang === 'ar'
            ? 'تم تعطيل المادة وإشعار الأستاذ والطلاب المسجلين.'
            : 'Course disabled. Teacher and enrolled students have been notified.'
        );
      } else {
        toast.success(lang === 'ar' ? 'تم إعادة تفعيل المادة.' : 'Course activated successfully.');
      }
      fetchData(search);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update course status.');
    }
  };

  const handleDelete = async (course) => {
    const hasStudents = (course.students_count ?? 0) > 0;
    const accepted = await confirm({
      title: hasStudents
        ? lang === 'ar'
          ? 'تعطيل المادة الدراسية'
          : 'Disable Course'
        : lang === 'ar'
          ? 'حذف المادة الدراسية'
          : 'Delete Course',
      message: hasStudents
        ? lang === 'ar'
          ? `المادة "${course.course_name}" فيها طلاب مسجلون. سيتم تحويلها إلى معطلة وإرسال إشعار للأستاذ والطلاب. هل تريد المتابعة؟`
          : `"${course.course_name}" has enrolled students. It will be marked as disabled and notifications will be sent to the teacher and enrolled students.`
        : lang === 'ar'
          ? `هل أنت متأكد من حذف المادة "${course.course_name}"؟`
          : `Are you sure you want to delete "${course.course_name}"?`,
      confirmText: hasStudents
        ? lang === 'ar'
          ? 'تعطيل وإشعار'
          : 'Disable & Notify'
        : lang === 'ar'
          ? 'حذف'
          : 'Delete',
      variant: hasStudents ? 'warning' : 'danger',
    });
    if (!accepted) return;
    try {
      const res = await api.delete(`/admin/courses/${course.id}`);
      if (res.data?.disabled) {
        toast.warning(
          lang === 'ar'
            ? 'المادة فيها طلاب مسجلون، لذلك تم تحويلها إلى Disabled وإشعار الأستاذ والطلاب.'
            : res.data.message
        );
      } else {
        toast.success(lang === 'ar' ? 'تم حذف المادة بنجاح.' : 'Course deleted successfully.');
      }
      fetchData(search);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete course.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full sm:max-w-sm">
          <Search className="w-4 h-4 text-espresso-muted absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={t('searchCoursesPlaceholder')}
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="w-full ps-9 pe-3 py-2 rounded-lg border border-cream-dark bg-white text-sm focus:outline-none focus:ring-2 focus:ring-burgundy/30"
          />
        </div>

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
                <th className="px-5 py-3 text-center">{t('status')}</th>
                <th className="px-5 py-3 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-dark">
              {loading ? (
                <TableSkeleton rows={4} columns={7} />
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-espresso-muted">
                    {t('noCoursesFound')}
                  </td>
                </tr>
              ) : (
                courses.map((c) => (
                  <tr key={c.id} className={c.status === 'disabled' ? 'bg-red-50/30 hover:bg-red-50/50' : 'hover:bg-cream/40'}>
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
                    <td className="px-5 py-3.5 text-center">
                      <select
                        value={c.status || 'active'}
                        onChange={(e) => handleStatusChange(c, e.target.value)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border cursor-pointer focus:outline-none ${
                          c.status === 'disabled'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        <option value="active">{t('active')}</option>
                        <option value="disabled">{lang === 'ar' ? 'معطلة' : 'Disabled'}</option>
                      </select>
                    </td>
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

        {meta && meta.last_page > 1 && (
          <div className="px-5 py-3 border-t border-cream-dark flex items-center justify-between text-sm">
            <span className="text-espresso-muted">
              {t('pageOf')
                .replace('{current}', meta.current_page)
                .replace('{last}', meta.last_page)
                .replace('{total}', meta.total)}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={meta.current_page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded border border-cream-dark disabled:opacity-40 hover:bg-cream"
              >
                {t('previous')}
              </button>
              <button
                type="button"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded border border-cream-dark disabled:opacity-40 hover:bg-cream"
              >
                {t('next')}
              </button>
            </div>
          </div>
        )}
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

          {editing && (
            <div>
              <label className="block text-sm font-medium mb-1">{t('status')}</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark bg-white focus:outline-none focus:ring-2 focus:ring-burgundy/30"
              >
                <option value="active">{t('active')}</option>
                <option value="disabled">{lang === 'ar' ? 'معطلة (Disabled)' : 'Disabled'}</option>
              </select>
            </div>
          )}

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
