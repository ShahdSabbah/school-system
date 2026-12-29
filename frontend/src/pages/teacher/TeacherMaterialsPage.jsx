import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, Trash2, Upload } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

// صفحة رفع وعرض وحذف المذكرات التعليمية لمادة المعلم
export default function TeacherMaterialsPage() {
  const { courseId } = useParams();
  const { t, lang } = useLanguage();
  const toast = useToast();
  const confirm = useConfirm();
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState({ type: '', text: '' });
  const [uploading, setUploading] = useState(false);

  const fetchMaterials = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/teacher/courses/${courseId}/materials`);
      setMaterials(res.data.data || []);
    } catch (err) {
      setStatus({ type: 'error', text: err.response?.data?.message || 'Failed to load materials.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, [courseId]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setStatus({ type: 'error', text: 'Please select a file first.' });
      return;
    }

    setUploading(true);
    setStatus({ type: '', text: '' });

    const formData = new FormData();
    formData.append('course_id', courseId);
    formData.append('title', title);
    if (description) formData.append('description', description);
    formData.append('file', file);

    try {
      await api.post('/teacher/materials', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(t('materialUploaded'));
      setStatus({ type: '', text: '' });
      setTitle('');
      setDescription('');
      setFile(null);
      e.target.reset();
      fetchMaterials();
    } catch (err) {
      const errors = err.response?.data?.errors;
      const msg = errors ? Object.values(errors).flat().join(' ') : err.response?.data?.message || 'Upload failed.';
      setStatus({ type: 'error', text: msg });
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    const accepted = await confirm({
      title: lang === 'ar' ? 'حذف المذكرة' : 'Delete Material',
      message:
        lang === 'ar'
          ? 'هل أنت متأكد من حذف هذه المذكرة نهائياً؟'
          : 'Are you sure you want to delete this material permanently?',
      confirmText: lang === 'ar' ? 'حذف' : 'Delete',
    });
    if (!accepted) return;
    try {
      await api.delete(`/teacher/materials/${id}`);
      toast.success(lang === 'ar' ? 'تم حذف المذكرة بنجاح.' : 'Material deleted successfully.');
      fetchMaterials();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete material.');
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '-';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
        <h3 className="font-heading text-2xl font-bold text-espresso">{t('courseMaterials')}</h3>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-6">
            <div className="flex items-center gap-2 mb-4">
              <Upload className="w-5 h-5 text-burgundy" />
              <h4 className="font-heading text-lg font-bold text-espresso">{t('uploadMaterial')}</h4>
            </div>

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

            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">{t('title')}</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-cream-dark text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">{t('descriptionOptional')}</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-cream-dark text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">{t('fileLabel')}</label>
                <input
                  type="file"
                  required
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.zip"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-sm text-espresso-muted file:me-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-burgundy/10 file:text-burgundy file:font-semibold hover:file:bg-burgundy/20"
                />
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full py-2.5 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark active:scale-[0.98] disabled:opacity-60 transition"
              >
                {uploading ? t('uploading') : t('uploadMaterial')}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-6">
            <h4 className="font-heading text-lg font-bold text-espresso mb-4">{t('uploadedFilesTitle')}</h4>

            {loading ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-16 rounded-xl bg-cream-dark/60" />
                <div className="h-16 rounded-xl bg-cream-dark/60" />
              </div>
            ) : materials.length === 0 ? (
              <p className="text-sm text-espresso-muted py-8 text-center">{t('noMaterialsYet')}</p>
            ) : (
              <div className="space-y-3">
                {materials.map((m) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-xl border border-cream-dark bg-cream/30 flex items-start justify-between gap-4"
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
                        <p className="text-xs text-espresso-muted/80 mt-1.5">
                          {m.file_name} | {m.file_type?.toUpperCase()} | {formatSize(m.file_size)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(m.id)}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition shrink-0"
                      title={t('delete')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
