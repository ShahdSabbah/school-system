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
  specialization: '',
  is_active: true,
};

// صفحة إدارة المعلمين (عرض، بحث، إضافة، تعديل، وحذف)
export default function TeachersPage() {
  const { t, lang } = useLanguage();
  const toast = useToast();
  const confirm = useConfirm();
  const [teachers, setTeachers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchTeachers = async (targetPage = page, query = search) => {
    setLoading(true);
    try {
      const res = await api.get('/admin/teachers', {
        params: { page: targetPage, search: query || undefined },
      });
      setTeachers(res.data.data || []);
      setMeta(res.data.meta || null);
    } catch {
      toast.error('Failed to load teachers.');
    } finally {
      setLoading(false);
    }
  };

  // بحث فوري عند الكتابة مع تأخير بسيط (Debounce)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchTeachers(page, search);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [page, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (teacher) => {
    setEditing(teacher);
    setForm({
      username: teacher.username || '',
      email: teacher.email || '',
      password: '',
      name: teacher.name || '',
      phone: teacher.phone || '',
      specialization: teacher.specialization || '',
      is_active: Boolean(teacher.is_active),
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

      if (editing) {
        await api.put(`/admin/teachers/${editing.id}`, payload);
        toast.success(lang === 'ar' ? 'تم تحديث بيانات المعلم بنجاح.' : 'Teacher updated successfully.');
      } else {
        await api.post('/admin/teachers', payload);
        toast.success(lang === 'ar' ? 'تم إضافة المعلم بنجاح.' : 'Teacher created successfully.');
      }

      setModalOpen(false);
      fetchTeachers(page, search);
    } catch (err) {
      const errors = err.response?.data?.errors;
      const msg = errors ? Object.values(errors).flat().join(' ') : err.response?.data?.message || 'Save failed.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (teacher) => {
    const accepted = await confirm({
      title: lang === 'ar' ? 'حذف المعلم' : 'Delete Teacher',
      message:
        lang === 'ar'
          ? `هل أنت متأكد من حذف المعلم "${teacher.name}"؟ لا يمكن التراجع عن هذا الإجراء.`
          : `Are you sure you want to delete teacher "${teacher.name}"? This action cannot be undone.`,
      confirmText: lang === 'ar' ? 'حذف' : 'Delete',
    });
    if (!accepted) return;
    try {
      await api.delete(`/admin/teachers/${teacher.id}`);
      toast.success(lang === 'ar' ? 'تم حذف المعلم بنجاح.' : 'Teacher deleted successfully.');
      fetchTeachers(page, search);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete teacher.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full sm:max-w-sm">
          <Search className="w-4 h-4 text-espresso-muted absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={t('searchTeachersPlaceholder')}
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
          <span>{t('addTeacher')}</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-cream/80 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 text-start">{t('name')}</th>
                <th className="px-5 py-3 text-start">{t('username')}</th>
                <th className="px-5 py-3 text-start">{t('email')}</th>
                <th className="px-5 py-3 text-start">{t('specialization')}</th>
                <th className="px-5 py-3 text-center">{t('courses')}</th>
                <th className="px-5 py-3 text-center">{t('status')}</th>
                <th className="px-5 py-3 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-dark">
              {loading ? (
                <TableSkeleton rows={5} columns={7} />
              ) : teachers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-espresso-muted">
                    {t('noTeachersFound')}
                  </td>
                </tr>
              ) : (
                teachers.map((item) => (
                  <tr key={item.id} className="hover:bg-cream/40">
                    <td className="px-5 py-3.5 font-semibold text-espresso">{item.name}</td>
                    <td className="px-5 py-3.5 text-espresso-muted">{item.username}</td>
                    <td className="px-5 py-3.5 text-espresso-muted">{item.email}</td>
                    <td className="px-5 py-3.5">{item.specialization || '-'}</td>
                    <td className="px-5 py-3.5 text-center tabular-nums">{item.courses_count ?? 0}</td>
                    <td className="px-5 py-3.5 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          item.is_active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {item.is_active ? t('active') : t('inactive')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-end space-x-1">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="p-1.5 rounded-lg text-burgundy hover:bg-burgundy/10 transition"
                        title={t('edit')}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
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
        title={editing ? t('editTeacher') : t('addNewTeacher')}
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
                name="teacher_username"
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
                name="teacher_email"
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
                name="teacher_password"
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
              <label className="block text-sm font-medium mb-1">{t('phone')}</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('specialization')}</label>
              <input
                type="text"
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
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
              {saving ? t('saving') : editing ? t('saveChanges') : t('createTeacher')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
