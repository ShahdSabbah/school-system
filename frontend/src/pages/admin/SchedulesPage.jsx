import { useEffect, useState } from 'react';
import { CalendarDays, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { TableSkeleton } from '../../components/TableSkeleton';

const DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];

// صفحة إدارة الجدول الدراسي الأسبوعي للمواد مع منع تعارض المواعيد
export default function SchedulesPage() {
  const { t, lang } = useLanguage();
  const toast = useToast();
  const confirm = useConfirm();
  const [schedules, setSchedules] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    course_id: '',
    day_of_week: 'Saturday',
    start_time: '08:30',
    end_time: '10:00',
    room_location: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [schRes, coRes] = await Promise.all([
        api.get('/admin/schedules'),
        api.get('/admin/courses', { params: { status: 'active', per_page: 200 } }),
      ]);
      setSchedules(schRes.data.data || []);
      setCourses(coRes.data.data || []);
    } catch {
      toast.error('Failed to load schedules.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      await api.post('/admin/schedules', {
        ...form,
        course_id: Number(form.course_id),
      });
      toast.success(t('scheduleAddedSuccess'));
      setForm({ ...form, room_location: '' });
      fetchData();
    } catch (err) {
      const errors = err.response?.data?.errors;
      const msg = errors ? Object.values(errors).flat().join(' ') : err.response?.data?.message || 'Failed to add slot.';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const accepted = await confirm({
      title: lang === 'ar' ? 'حذف موعد الحصة' : 'Delete Schedule Slot',
      message:
        lang === 'ar'
          ? 'هل أنت متأكد من حذف هذا الموعد من الجدول الدراسي؟'
          : 'Are you sure you want to delete this schedule slot?',
      confirmText: lang === 'ar' ? 'حذف' : 'Delete',
    });
    if (!accepted) return;
    try {
      await api.delete(`/admin/schedules/${id}`);
      toast.success(lang === 'ar' ? 'تم حذف الموعد بنجاح.' : 'Schedule slot deleted.');
      fetchData();
    } catch {
      toast.error('Failed to delete slot.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-6">
        <div className="flex items-center gap-2 mb-4">
          <CalendarDays className="w-5 h-5 text-burgundy" />
          <h3 className="font-heading text-lg font-bold text-espresso">{t('addScheduleSlot')}</h3>
        </div>

        <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div className="lg:col-span-2">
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
            <label className="block text-xs font-medium text-espresso-muted mb-1">{t('day')}</label>
            <select
              value={form.day_of_week}
              onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-cream-dark bg-white text-sm"
            >
              {DAYS.map((day) => (
                <option key={day} value={day}>
                  {t(day)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-espresso-muted mb-1">{t('start')}</label>
            <input
              type="time"
              required
              value={form.start_time}
              onChange={(e) => setForm({ ...form, start_time: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-cream-dark text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-espresso-muted mb-1">{t('end')}</label>
            <input
              type="time"
              required
              value={form.end_time}
              onChange={(e) => setForm({ ...form, end_time: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-cream-dark text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark active:scale-[0.98] disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? t('adding') : t('add')}</span>
          </button>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-espresso-muted mb-1">{t('roomLocation')}</label>
            <input
              type="text"
              placeholder="Lab B-204"
              value={form.room_location}
              onChange={(e) => setForm({ ...form, room_location: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-cream-dark text-sm"
            />
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start">
            <thead className="bg-cream/80 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 text-start">{t('day')}</th>
                <th className="px-5 py-3 text-start">{t('time')}</th>
                <th className="px-5 py-3 text-start">{t('course')}</th>
                <th className="px-5 py-3 text-start">{t('teacher')}</th>
                <th className="px-5 py-3 text-start">{t('room')}</th>
                <th className="px-5 py-3 text-end">{t('actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-dark">
              {loading ? (
                <TableSkeleton rows={4} columns={6} />
              ) : schedules.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-espresso-muted">
                    {t('noSchedulesYet')}
                  </td>
                </tr>
              ) : (
                schedules.map((slot) => (
                  <tr key={slot.id} className="hover:bg-cream/40">
                    <td className="px-5 py-3.5 font-semibold text-burgundy">{t(slot.day_of_week)}</td>
                    <td className="px-5 py-3.5 tabular-nums">
                      {slot.start_time?.slice(0, 5)} - {slot.end_time?.slice(0, 5)}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-espresso">
                      {slot.course?.course_code} - {slot.course?.course_name}
                    </td>
                    <td className="px-5 py-3.5 text-espresso-muted">
                      {slot.course?.teacher?.name || t('unassigned')}
                    </td>
                    <td className="px-5 py-3.5">{slot.room_location || '-'}</td>
                    <td className="px-5 py-3.5 text-end">
                      <button
                        type="button"
                        onClick={() => handleDelete(slot.id)}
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
