import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import Modal from '../../components/Modal';
import { TableSkeleton } from '../../components/TableSkeleton';

const emptyForm = {
  username: '',
  email: '',
  password: '',
  name: '',
  phone: '',
  address: '',
  date_of_birth: '',
  academic_year: '',
  is_active: true,
};

// صفحة إدارة الطلاب مع البحث والفلترة حسب الصف والترقيم
export default function StudentsPage() {
  const { t, lang } = useLanguage();
  const toast = useToast();
  const confirm = useConfirm();
  const [students, setStudents] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchStudents = async (targetPage = page, query = search, year = yearFilter) => {
    setLoading(true);
    try {
      const res = await api.get('/admin/students', {
        params: {
          page: targetPage,
          search: query || undefined,
          academic_year: year || undefined,
        },
      });
      setStudents(res.data.data || []);
      setMeta(res.data.meta || null);
    } catch {
      toast.error('Failed to load students.');
    } finally {
      setLoading(false);
    }
  };

  // بحث فوري عند الكتابة مع تأخير بسيط (Debounce) وإعادة الترقيم للصفحة الأولى
  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchStudents(page, search, yearFilter);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [page, yearFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (student) => {
    setEditing(student);
    setForm({
      username: student.username || '',
      email: student.email || '',
      password: '',
      name: student.name || '',
      phone: student.phone || '',
      address: student.address || '',
      date_of_birth: student.date_of_birth || '',
      academic_year: student.academic_year || '',
      is_active: Boolean(student.is_active),
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = { ...form };
      if (editing && !payload.password) delete payload.password;
      if (!payload.date_of_birth) delete payload.date_of_birth;

      if (editing) {
        await api.put(`/admin/students/${editing.id}`, payload);
        toast.success(lang === 'ar' ? 'تم تحديث بيانات الطالب بنجاح.' : 'Student updated successfully.');
      } else {
        await api.post('/admin/students', payload);
        toast.success(lang === 'ar' ? 'تم إضافة الطالب بنجاح.' : 'Student created successfully.');
      }

      setModalOpen(false);
      fetchStudents(page, search, yearFilter);
    } catch (err) {
      const errors = err.response?.data?.errors;
      const msg = errors ? Object.values(errors).flat().join(' ') : err.response?.data?.message || 'Save failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (student) => {
    const accepted = await confirm({
      title: lang === 'ar' ? 'حذف الطالب' : 'Delete Student',
      message:
        lang === 'ar'
          ? `هل أنت متأكد من حذف الطالب "${student.name}"؟ لا يمكن التراجع عن هذا الإجراء.`
          : `Are you sure you want to delete student "${student.name}"? This action cannot be undone.`,
      confirmText: lang === 'ar' ? 'حذف' : 'Delete',
    });
    if (!accepted) return;
    try {
      await api.delete(`/admin/students/${student.id}`);
      toast.success(lang === 'ar' ? 'تم حذف الطالب بنجاح.' : 'Student deleted successfully.');
      fetchStudents(page, search, yearFilter);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete student.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-espresso-muted absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={t('searchStudentsPlaceholder')}
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              className="w-full ps-9 pe-3 py-2 rounded-lg border border-cream-dark bg-white text-sm focus:outline-none focus:ring-2 focus:ring-burgundy/30"
            />
          </div>

          <select
            value={yearFilter}
            onChange={(e) => {
              setPage(1);
              setYearFilter(e.target.value);
            }}
            className="px-3 py-2 rounded-lg border border-cream-dark bg-white text-sm focus:outline-none focus:ring-2 focus:ring-burgundy/30"
          >
            <option value="">{t('allGrades')}</option>
            <option value="Grade 10">Grade 10</option>
            <option value="Grade 11">Grade 11</option>
            <option value="Grade 12">Grade 12</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark active:scale-[0.98] transition shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{t('addStudent')}</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-cream/80 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 text-start">{t('name')}</th>
                <th className="px-5 py-3 text-start">{t('email')}</th>
                <th className="px-5 py-3 text-start">{t('academicYear')}</th>
                <th className="px-5 py-3 text-start">{t('phone')}</th>
                <th className="px-5 py-3 text-center">{t('courses')}</th>
                <th className="px-5 py-3 text-center">{t('status')}</th>
                <th className="px-5 py-3 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-dark">
              {loading ? (
                <TableSkeleton rows={6} columns={7} />
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-espresso-muted">
                    {t('noStudentsFound')}
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="hover:bg-cream/40">
                    <td className="px-5 py-3.5 font-semibold text-espresso">{s.name}</td>
                    <td className="px-5 py-3.5 text-espresso-muted">{s.email}</td>
                    <td className="px-5 py-3.5">{s.academic_year || '-'}</td>
                    <td className="px-5 py-3.5 text-espresso-muted tabular-nums">{s.phone || '-'}</td>
                    <td className="px-5 py-3.5 text-center tabular-nums">{s.courses_count ?? 0}</td>
                    <td className="px-5 py-3.5 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          s.is_active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {s.is_active ? t('active') : t('inactive')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-end space-x-1">
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="p-1.5 rounded-lg text-burgundy hover:bg-burgundy/10 transition"
                        title={t('edit')}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(s)}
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
        title={editing ? t('editStudent') : t('addNewStudent')}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t('fullName')}</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('username')}</label>
              <input
                type="text"
                name="student_username"
                autoComplete="off"
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t('email')}</label>
              <input
                type="email"
                name="student_email"
                autoComplete="off"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                {t('password')} {editing && <span className="text-xs text-espresso-muted">({t('optional')})</span>}
              </label>
              <input
                type="password"
                name="student_password"
                autoComplete="new-password"
                required={!editing}
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t('academicYear')}</label>
              <input
                type="text"
                placeholder="Grade 11"
                value={form.academic_year}
                onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('dateOfBirth')}</label>
              <input
                type="date"
                value={form.date_of_birth}
                onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t('phone')}</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('address')}</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
              />
            </div>
          </div>

          {editing && (
            <label className="flex items-center gap-2 text-sm text-espresso pt-1">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="rounded border-cream-dark text-burgundy focus:ring-burgundy accent-burgundy"
              />
              <span>{t('accountActive')}</span>
            </label>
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
              {saving ? t('saving') : editing ? t('saveChanges') : t('createStudent')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
