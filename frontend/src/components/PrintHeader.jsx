import { GraduationCap } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

// ترويسة رسمية تظهر عند الطباعة فقط لكشوف العلامات وتقارير الإدارة
export default function PrintHeader({ title, subtitle }) {
  const { t } = useLanguage();
  const printDate = new Date().toLocaleDateString('en-GB', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="print-only mb-6 pb-4 border-b-2 border-burgundy">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg bg-burgundy text-white flex items-center justify-center">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-espresso">{t('brand')}</h1>
            <p className="text-xs text-espresso-muted">{t('university')}</p>
          </div>
        </div>
        <div className="text-end text-xs text-espresso-muted">
          <p className="font-semibold text-espresso text-sm">{title}</p>
          {subtitle && <p className="mt-0.5">{subtitle}</p>}
          <p className="mt-0.5 tabular-nums">{printDate}</p>
        </div>
      </div>
    </div>
  );
}
