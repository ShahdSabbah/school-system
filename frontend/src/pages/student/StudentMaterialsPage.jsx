import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, FileText } from 'lucide-react';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';

// صفحة استعراض وتحميل المذكرات التعليمية لمادة الطالب المسجل بها
export default function StudentMaterialsPage() {
  const { courseId } = useParams();
  const { t, lang } = useLanguage();
  const toast = useToast();
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/student/courses/${courseId}/materials`)
      .then((res) => setMaterials(res.data.data || []))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load course materials.'))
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

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/student/courses"
          className="inline-flex items-center gap-1.5 text-sm text-burgundy font-medium hover:underline mb-1"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t('backToMyCourses')}</span>
        </Link>
        <h3 className="font-heading text-2xl font-bold text-espresso">{t('courseMaterials')}</h3>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-cream-dark shadow-xs p-6">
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
    </div>
  );
}
