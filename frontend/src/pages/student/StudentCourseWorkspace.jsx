import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  Clock,
  Download,
  FileText,
  GraduationCap,
  MapPin,
} from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';

// صفحة المادة الموحدة للطالب بأسلوب Moodle مع تبويبات: نظرة عامة، المذكرات، العلامات، الحضور والغياب
export default function StudentCourseWorkspace() {
  const { courseId } = useParams();
  const { t, lang } = useLanguage();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [course, setCourse] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [grade, setGrade] = useState(null);
  const [attendanceSummary, setAttendanceSummary] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    // جلب كل بيانات المادة بالتوازي لتسريع تحميل الصفحة
    Promise.all([
      api.get('/student/my-courses'),
      api.get(`/student/courses/${courseId}/materials`),
      api.get('/student/schedule'),
      api.get('/student/my-grades'),
      api.get('/student/my-attendance', { params: { course_id: courseId } }),
    ])
      .then(([coursesRes, materialsRes, scheduleRes, gradesRes, attendanceRes]) => {
        const numericId = Number(courseId);
        const foundCourse = (coursesRes.data.data || []).find((c) => c.id === numericId);
        setCourse(foundCourse || null);
        setMaterials(materialsRes.data.data || []);
        setSchedules((scheduleRes.data.data || []).filter((s) => s.course_id === numericId));
        setGrade((gradesRes.data.data || []).find((g) => g.course_id === numericId) || null);
        setAttendanceSummary(attendanceRes.data.summary || null);
        setAttendanceRecords(attendanceRes.data.data || []);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Unable to load course workspace.');
      })
      .finally(() => setLoading(false));
  }, [courseId]);

  const handleDownload = async (material) => {
    setDownloadingId(material.id);
    try {
      const res = await api.get(`/student/materials/${material.id}/download`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', material.file_name || 'material');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error(lang === 'ar' ? 'فشل تحميل الملف.' : 'Failed to download file.');
    } finally {
      setDownloadingId(null);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '-';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-32 rounded-2xl bg-cream-dark/70" />
        <div className="h-64 rounded-xl bg-cream-dark/50" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="space-y-4">
        <Link
          to="/student"
          className="inline-flex items-center gap-1.5 text-sm text-burgundy font-medium hover:underline"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t('backToMyCourses')}</span>
        </Link>
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error || 'Course not found.'}
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: t('tabOverview'), icon: BookOpen },
    { id: 'materials', label: `${t('tabMaterials')} (${materials.length})`, icon: FileText },
    { id: 'grades', label: t('tabGrades'), icon: Award },
    { id: 'attendance', label: t('attendance'), icon: CalendarCheck },
  ];

  const attendanceBadgeStyles = {
    present: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    absent: 'bg-red-50 text-red-700 border border-red-200',
    late: 'bg-amber-50 text-amber-700 border border-amber-200',
  };

  const passed = grade && grade.total !== null ? Number(grade.total) >= 50 : null;

  return (
    <div className="space-y-6">
      <Link
        to="/student"
        className="inline-flex items-center gap-1.5 text-sm text-burgundy font-medium hover:underline"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        <span>{t('backToMyCourses')}</span>
      </Link>

      {/* ترويسة المادة */}
      <div className="bg-burgundy-dark text-white rounded-2xl p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="px-2.5 py-0.5 rounded-md bg-gold-light text-burgundy-dark text-xs font-bold">
            {course.course_code}
          </span>
          {course.status === 'disabled' && (
            <span className="px-2.5 py-0.5 rounded-full bg-red-500 text-white text-xs font-bold">
              {lang === 'ar' ? 'معطلة / غير متاحة' : 'Disabled'}
            </span>
          )}
          <span className="text-xs text-white/75">
            {course.semester} {course.academic_year} | {course.credit_hours} {t('credits')}
          </span>
        </div>
        <h2 className="font-heading text-2xl sm:text-3xl font-bold">{course.course_name}</h2>
        {course.status === 'disabled' && (
          <p className="mt-3 text-xs bg-white/10 border border-white/20 text-white rounded-lg px-3 py-2">
            {lang === 'ar'
              ? 'ملاحظة: هذه المادة لم تعد متاحة وتم إيقافها من الإدارة. تبقى سجلاتك وعلاماتك السابقة محفوظة.'
              : 'Note: This course is no longer available and has been disabled by the administration. Your previous records remain preserved.'}
          </p>
        )}
        <p className="inline-flex items-center gap-1.5 text-sm text-white/80 mt-2">
          <GraduationCap className="w-4 h-4 text-gold-light" />
          {course.teacher?.name || t('unassigned')}
        </p>
      </div>

      {/* شريط التبويبات (Moodle Tabs) */}
      <div className="flex flex-wrap gap-2 border-b border-cream-dark pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                isActive
                  ? 'bg-burgundy text-white shadow-xs'
                  : 'bg-white border border-cream-dark text-espresso-muted hover:text-burgundy hover:border-burgundy/30'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* محتوى التبويب النشط */}
      {activeTab === 'overview' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-xl border border-cream-dark shadow-xs p-6 space-y-4">
            <h3 className="font-heading text-lg font-bold text-espresso">{t('description')}</h3>
            <p className="text-sm text-espresso-muted leading-relaxed">
              {course.description || t('noDescription')}
            </p>

            <div className="pt-4 border-t border-cream-dark">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-espresso-muted mb-2">
                {t('instructor')}
              </p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-burgundy/10 text-burgundy font-bold flex items-center justify-center">
                  {(course.teacher?.name || 'U').charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-espresso text-sm">
                    {course.teacher?.name || t('unassigned')}
                  </p>
                  <p className="text-xs text-espresso-muted">
                    {course.teacher?.specialization || course.teacher?.email || ''}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-xl border border-cream-dark shadow-xs p-6">
            <h3 className="font-heading text-lg font-bold text-espresso flex items-center gap-2 mb-4">
              <CalendarDays className="w-4 h-4 text-burgundy" />
              <span>{t('classTimes')}</span>
            </h3>
            {schedules.length === 0 ? (
              <p className="text-sm text-espresso-muted">{t('noScheduleForCourse')}</p>
            ) : (
              <div className="space-y-3">
                {schedules.map((slot) => (
                  <div key={slot.id} className="p-3.5 rounded-lg bg-cream/60 border border-cream-dark">
                    <p className="font-semibold text-burgundy text-sm">{t(slot.day_of_week)}</p>
                    <div className="flex items-center justify-between text-xs text-espresso-muted mt-1.5">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        {slot.start_time?.slice(0, 5)} - {slot.end_time?.slice(0, 5)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {slot.room_location || '-'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'materials' && (
        <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-6">
          {materials.length === 0 ? (
            <p className="text-sm text-espresso-muted py-8 text-center">{t('noMaterialsYet')}</p>
          ) : (
            <div className="space-y-3">
              {materials.map((m) => (
                <div
                  key={m.id}
                  className="p-4 rounded-xl border border-cream-dark bg-cream/30 flex items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-burgundy/10 text-burgundy flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-espresso text-sm">{m.title}</p>
                      {m.description && (
                        <p className="text-xs text-espresso-muted mt-0.5">{m.description}</p>
                      )}
                      <p className="text-xs text-espresso-muted/80 mt-1">
                        {m.file_name} | {m.file_type?.toUpperCase()} | {formatSize(m.file_size)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={downloadingId === m.id}
                    onClick={() => handleDownload(m)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-burgundy text-white text-xs font-semibold hover:bg-burgundy-dark active:scale-[0.98] disabled:opacity-60 transition shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloadingId === m.id ? t('downloading') : t('download')}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'grades' && (
        <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-6">
          {!grade ? (
            <p className="text-sm text-espresso-muted py-8 text-center">{t('noGradeForCourse')}</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="p-4 rounded-xl bg-cream/60 border border-cream-dark text-center">
                <p className="text-xs uppercase font-semibold text-espresso-muted">{t('midterm')}</p>
                <p className="font-heading text-2xl font-bold text-espresso mt-1 tabular-nums">
                  {grade.midterm ?? '-'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-cream/60 border border-cream-dark text-center">
                <p className="text-xs uppercase font-semibold text-espresso-muted">{t('practical')}</p>
                <p className="font-heading text-2xl font-bold text-espresso mt-1 tabular-nums">
                  {grade.practical ?? '-'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-cream/60 border border-cream-dark text-center">
                <p className="text-xs uppercase font-semibold text-espresso-muted">{t('final')}</p>
                <p className="font-heading text-2xl font-bold text-espresso mt-1 tabular-nums">
                  {grade.final ?? '-'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-burgundy text-white text-center">
                <p className="text-xs uppercase font-semibold text-gold-light">{t('total')}</p>
                <p className="font-heading text-2xl font-bold mt-1 tabular-nums">
                  {grade.total ?? '-'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-cream-dark flex flex-col items-center justify-center">
                <p className="text-xs uppercase font-semibold text-espresso-muted mb-1">{t('result')}</p>
                {passed !== null ? (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      passed
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {passed ? t('pass') : t('fail')}
                  </span>
                ) : (
                  '-'
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="space-y-4">
          {attendanceSummary && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-burgundy text-white rounded-xl p-4 text-center shadow-xs">
                <p className="text-xs uppercase font-semibold text-gold-light">{t('attendanceRate')}</p>
                <p className="font-heading text-2xl font-bold mt-1 tabular-nums">
                  {attendanceSummary.attendance_rate}%
                </p>
              </div>
              <div className="bg-white rounded-xl border border-cream-dark p-4 text-center shadow-xs">
                <p className="text-xs uppercase font-semibold text-espresso-muted">{t('present')}</p>
                <p className="font-heading text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                  {attendanceSummary.present_count}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-cream-dark p-4 text-center shadow-xs">
                <p className="text-xs uppercase font-semibold text-espresso-muted">{t('absent')}</p>
                <p className="font-heading text-2xl font-bold text-red-700 mt-1 tabular-nums">
                  {attendanceSummary.absent_count}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-cream-dark p-4 text-center shadow-xs">
                <p className="text-xs uppercase font-semibold text-espresso-muted">{t('late')}</p>
                <p className="font-heading text-2xl font-bold text-amber-700 mt-1 tabular-nums">
                  {attendanceSummary.late_count}
                </p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-cream-dark shadow-xs overflow-hidden">
            {attendanceRecords.length === 0 ? (
              <p className="text-sm text-espresso-muted py-10 text-center">{t('noAttendanceRecords')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-start">
                  <thead className="bg-cream/80 text-espresso-muted text-[11px] font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3 text-start">{t('date')}</th>
                      <th className="px-5 py-3 text-center">{t('status')}</th>
                      <th className="px-5 py-3 text-start">{t('notes')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-dark">
                    {attendanceRecords.map((record) => (
                      <tr key={record.id} className="hover:bg-cream/40">
                        <td className="px-5 py-3.5 tabular-nums font-medium" dir="ltr">
                          {record.attendance_date?.slice(0, 10)}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              attendanceBadgeStyles[record.status] || ''
                            }`}
                          >
                            {t(record.status)}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-espresso-muted">{record.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
