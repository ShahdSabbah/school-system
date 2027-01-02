import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Search, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import SearchableSelect from '../../components/SearchableSelect';
import { TableSkeleton } from '../../components/TableSkeleton';

// قائمة السنوات الأكاديمية المتاحة للاختيار في نموذج التسجيل
const ACADEMIC_YEARS = ['2023/2024', '2024/2025', '2025/2026', '2026/2027', '2027/2028'];

// صفحة تسجيل الطلاب في عدة مواد دفعة واحدة مع التحقق من عدم تعارض الجدول
export default function EnrollmentsPage() {
  const { t, lang } = useLanguage();
  const toast = useToast();
  const confirm = useConfirm();
  const [enrollments, setEnrollments] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [tableSearch, setTableSearch] = useState('');
  const [studentEnrollments, setStudentEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [studentId, setStudentId] = useState('');
  const [semester, setSemester] = useState('Semester 1');
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [selectedCourseIds, setSelectedCourseIds] = useState([]);
  const [saving, setSaving] = useState(false);

  // جلب قائمة الطلاب وجميع المواد الفعالة لمرة واحدة بدون حد الـ 10
  useEffect(() => {
    Promise.all([
      api.get('/admin/students', { params: { per_page: 200 } }),
      api.get('/admin/courses', { params: { status: 'active', per_page: 200 } }),
    ])
      .then(([stRes, coRes]) => {
        setStudents(stRes.data.data || []);
        setCourses(coRes.data.data || []);
      })
      .catch(() => {
        toast.error(lang === 'ar' ? 'فشل تحميل الطلاب أو المواد.' : 'Failed to load students or courses.');
      });
  }, []);

  // جلب جدول التسجيلات مع دعم البحث الفوري والترقيم
  const fetchEnrollments = async (targetPage = page, query = tableSearch) => {
    setLoading(true);
    try {
      const enRes = await api.get('/admin/enrollments', {
        params: {
          page: targetPage,
          per_page: 15,
          search: query || undefined,
        },
      });
      setEnrollments(enRes.data.data || []);
      setMeta(enRes.data.meta || null);
    } catch {
      toast.error(lang === 'ar' ? 'فشل تحميل بيانات التسجيل.' : 'Failed to load enrollments data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchEnrollments(page, tableSearch);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [page, tableSearch]);

  // جلب جميع تسجيلات الطالب المحدد مباشرة لضمان دقة حالة "مسجل مسبقاً" مهما كبر عدد السجلات
  const fetchStudentEnrollments = async () => {
    if (!studentId) {
      setStudentEnrollments([]);
      return;
    }
    try {
      const res = await api.get('/admin/enrollments', {
        params: {
          student_id: studentId,
          semester,
          academic_year: academicYear,
          per_page: 200,
        },
      });
      setStudentEnrollments(res.data.data || []);
    } catch {
      setStudentEnrollments([]);
    }
  };

  useEffect(() => {
    fetchStudentEnrollments();
  }, [studentId, semester, academicYear]);

  const alreadyEnrolledCourseIds = useMemo(
    () => new Set(studentEnrollments.map((item) => item.course?.id).filter(Boolean)),
    [studentEnrollments]
  );

  // إزالة أي مادة من الاختيار إذا أصبحت مسجلة مسبقاً بعد تغيير الطالب أو الفصل
  useEffect(() => {
    setSelectedCourseIds((prev) => prev.filter((id) => !alreadyEnrolledCourseIds.has(id)));
  }, [alreadyEnrolledCourseIds]);

  const availableCourseIds = useMemo(
    () => courses.filter((c) => !alreadyEnrolledCourseIds.has(c.id)).map((c) => c.id),
    [courses, alreadyEnrolledCourseIds]
  );

  const allAvailableSelected =
    availableCourseIds.length > 0 && availableCourseIds.every((id) => selectedCourseIds.includes(id));

  const toggleCourse = (courseId) => {
    if (alreadyEnrolledCourseIds.has(courseId)) return;
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const toggleSelectAll = () => {
    setSelectedCourseIds(allAvailableSelected ? [] : availableCourseIds);
  };

  // صياغة عدد المواد بشكل صحيح باللغة العربية (مفرد / مثنى / جمع)
  const formatCourseCountAr = (count) => {
    if (count === 1) return 'مادة واحدة';
    if (count === 2) return 'مادتين';
    if (count >= 3 && count <= 10) return `${count} مواد`;
    return `${count} مادة`;
  };

  const handleEnroll = async (e) => {
    e.preventDefault();
    if (!studentId) {
      toast.warning(lang === 'ar' ? 'اختر الطالب أولاً.' : 'Please select a student first.');
      return;
    }
    if (selectedCourseIds.length === 0) {
      toast.warning(
        lang === 'ar' ? 'اختر مادة واحدة على الأقل.' : 'Please select at least one course.'
      );
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/admin/enrollments', {
        student_id: Number(studentId),
        course_ids: selectedCourseIds,
        semester,
        academic_year: academicYear,
      });
      const enrolledCount = Number(res.data?.enrolled_count ?? selectedCourseIds.length);
      const skippedCount = Number(res.data?.skipped_count ?? 0);

      if (lang === 'ar') {
        const baseMsg = `تم تسجيل الطالب في ${formatCourseCountAr(enrolledCount)} بنجاح.`;
        const fullMsg =
          skippedCount > 0
            ? `${baseMsg} (تم تخطي ${formatCourseCountAr(skippedCount)} مسجلة مسبقاً).`
            : baseMsg;
        toast.success(fullMsg);
      } else {
        toast.success(res.data?.message || t('studentEnrolledSuccess'));
      }

      setSelectedCourseIds([]);
      fetchEnrollments(page, tableSearch);
      fetchStudentEnrollments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to enroll student.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const accepted = await confirm({
      title: lang === 'ar' ? 'إلغاء تسجيل الطالب' : 'Remove Enrollment',
      message:
        lang === 'ar'
          ? 'هل أنت متأكد من إلغاء تسجيل الطالب من هذه المادة؟'
          : 'Are you sure you want to remove this enrollment?',
      confirmText: lang === 'ar' ? 'إلغاء التسجيل' : 'Remove',
    });
    if (!accepted) return;
    try {
      await api.delete(`/admin/enrollments/${id}`);
      toast.success(lang === 'ar' ? 'تم إلغاء التسجيل بنجاح.' : 'Enrollment removed successfully.');
      fetchEnrollments(page, tableSearch);
      fetchStudentEnrollments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove enrollment.');
    }
  };

  const studentOptions = students.map((s) => ({
    value: s.id,
    label: s.name,
    sublabel: s.email,
  }));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-lg font-bold text-espresso">
            {lang === 'ar' ? 'تسجيل طالب في المواد' : t('enrollStudentInCourse')}
          </h3>
          {selectedCourseIds.length > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-burgundy/10 text-burgundy text-xs font-semibold tabular-nums">
              {lang === 'ar'
                ? `${selectedCourseIds.length} مادة محددة`
                : `${selectedCourseIds.length} selected`}
            </span>
          )}
        </div>

        <form onSubmit={handleEnroll} className="space-y-5">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-espresso-muted mb-1">{t('student')}</label>
              <SearchableSelect
                required
                options={studentOptions}
                value={studentId}
                onChange={setStudentId}
                placeholder={t('selectStudent')}
                searchPlaceholder={lang === 'ar' ? 'اكتب اسم الطالب أو الإيميل...' : 'Type student name or email...'}
                emptyText={lang === 'ar' ? 'لا توجد نتائج مطابقة' : 'No matching students'}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-espresso-muted mb-1">{t('semester')}</label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark bg-white text-sm"
              >
                <option value="Semester 1">{t('semester1')}</option>
                <option value="Semester 2">{t('semester2')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-espresso-muted mb-1">{t('academicYear')}</label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-cream-dark bg-white text-sm"
                dir="ltr"
              >
                {ACADEMIC_YEARS.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* شبكة اختيار عدة مواد دفعة واحدة */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-xs font-medium text-espresso-muted">
                {lang === 'ar' ? 'اختر المواد الدراسية المتاحة' : 'Select Active Courses'}
              </label>
              {availableCourseIds.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-xs font-semibold text-burgundy hover:underline cursor-pointer"
                >
                  {allAvailableSelected
                    ? lang === 'ar'
                      ? 'إلغاء تحديد الكل'
                      : 'Clear Selection'
                    : lang === 'ar'
                      ? 'تحديد الكل'
                      : 'Select All'}
                </button>
              )}
            </div>

            {courses.length === 0 ? (
              <p className="text-sm text-espresso-muted py-4 text-center rounded-lg border border-dashed border-cream-dark">
                {t('noCoursesFound')}
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {courses.map((c) => {
                  const isEnrolled = alreadyEnrolledCourseIds.has(c.id);
                  const isSelected = selectedCourseIds.includes(c.id);

                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={isEnrolled}
                      onClick={() => toggleCourse(c.id)}
                      className={`flex items-start gap-2.5 p-3 rounded-xl border text-start transition ${
                        isEnrolled
                          ? 'bg-emerald-50/60 border-emerald-200 cursor-not-allowed opacity-80'
                          : isSelected
                            ? 'bg-burgundy/5 border-burgundy ring-1 ring-burgundy/30 cursor-pointer'
                            : 'bg-cream/40 border-cream-dark hover:border-burgundy/40 cursor-pointer'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0 transition ${
                          isEnrolled
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : isSelected
                              ? 'bg-burgundy border-burgundy text-white'
                              : 'bg-white border-cream-dark'
                        }`}
                      >
                        {(isEnrolled || isSelected) && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-burgundy" dir="ltr">
                            {c.course_code}
                          </span>
                          {isEnrolled && (
                            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full">
                              {lang === 'ar' ? 'مسجل' : 'Enrolled'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-medium text-espresso truncate mt-0.5" dir="ltr">
                          {c.course_name}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving || selectedCourseIds.length === 0}
              className="inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark active:scale-[0.98] disabled:opacity-50 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>
                {saving
                  ? t('enrolling')
                  : selectedCourseIds.length > 0
                    ? lang === 'ar'
                      ? `تسجيل (${selectedCourseIds.length})`
                      : `Enroll (${selectedCourseIds.length})`
                    : t('enroll')}
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* بحث فوري وجدول التسجيلات مع ترقيم الصفحات */}
      <div className="relative w-full sm:max-w-sm">
        <Search className="w-4 h-4 text-espresso-muted absolute start-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder={
            lang === 'ar' ? 'ابحث باسم الطالب أو رمز المادة...' : 'Search by student or course...'
          }
          value={tableSearch}
          onChange={(e) => {
            setPage(1);
            setTableSearch(e.target.value);
          }}
          className="w-full ps-9 pe-3 py-2 rounded-lg border border-cream-dark bg-white text-sm focus:outline-none focus:ring-2 focus:ring-burgundy/30"
        />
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
                    <td className="px-5 py-3.5" dir="ltr">
                      <span className="font-semibold text-burgundy">{item.course?.course_code}</span>{' '}
                      - {item.course?.course_name}
                    </td>
                    <td className="px-5 py-3.5">
                      {item.semester === 'Semester 1'
                        ? t('semester1')
                        : item.semester === 'Semester 2'
                          ? t('semester2')
                          : item.semester}
                    </td>
                    <td className="px-5 py-3.5 tabular-nums">{item.academic_year}</td>
                    <td className="px-5 py-3.5 text-end">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition cursor-pointer"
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
    </div>
  );
}
