import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { useLanguage } from './LanguageContext';

const ConfirmContext = createContext(null);

// مزود نافذة تأكيد مخصصة بتصميم النظام بدلاً من window.confirm الافتراضية للمتصفح
export function ConfirmProvider({ children }) {
  const { lang } = useLanguage();
  const [state, setState] = useState(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        const normalized =
          typeof options === 'string'
            ? { message: options }
            : options || {};
        setState({
          title: normalized.title || (lang === 'ar' ? 'تأكيد الحذف' : 'Confirm Action'),
          message: normalized.message || '',
          confirmText: normalized.confirmText || (lang === 'ar' ? 'حذف' : 'Delete'),
          cancelText: normalized.cancelText || (lang === 'ar' ? 'إلغاء' : 'Cancel'),
          variant: normalized.variant || 'danger',
          resolve,
        });
      }),
    [lang]
  );

  const handleClose = useCallback(
    (result) => {
      if (state?.resolve) state.resolve(result);
      setState(null);
    },
    [state]
  );

  // إغلاق نافذة التأكيد عند الضغط على زر Escape
  useEffect(() => {
    if (!state) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClose(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state, handleClose]);

  const isWarning = state?.variant === 'warning';

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}

      {state && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-espresso/45 backdrop-blur-[2px]"
          onClick={() => handleClose(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-cream-dark shadow-2xl overflow-hidden toast-slide-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    isWarning
                      ? 'bg-amber-50 text-amber-600 border border-amber-200'
                      : 'bg-red-50 text-red-600 border border-red-200'
                  }`}
                >
                  {isWarning ? <AlertTriangle className="w-5 h-5" /> : <Trash2 className="w-5 h-5" />}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-heading text-lg font-bold text-espresso">{state.title}</h3>
                  <p className="text-sm text-espresso-muted mt-1 leading-relaxed break-words">
                    {state.message}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleClose(false)}
                  className="p-1 rounded-lg text-espresso-muted hover:text-espresso hover:bg-cream transition cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-6 py-4 bg-cream/60 border-t border-cream-dark flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => handleClose(false)}
                className="px-4 py-2 rounded-lg border border-cream-dark bg-white text-sm font-medium text-espresso hover:bg-cream transition cursor-pointer"
              >
                {state.cancelText}
              </button>
              <button
                type="button"
                onClick={() => handleClose(true)}
                className={`px-5 py-2 rounded-lg text-sm font-semibold text-white active:scale-[0.98] transition cursor-pointer ${
                  isWarning
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {state.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm must be used within a ConfirmProvider');
  }
  return ctx;
}
