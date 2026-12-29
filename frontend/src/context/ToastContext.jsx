import { createContext, useCallback, useContext, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

const ToastContext = createContext(null);

// أنماط الألوان والأيقونات لكل نوع إشعار (Toast) حسب العملية
const TOAST_STYLES = {
  success: {
    container: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    iconWrap: 'bg-emerald-100 text-emerald-700',
    bar: 'bg-emerald-600',
    Icon: CheckCircle2,
  },
  error: {
    container: 'bg-red-50 border-red-200 text-red-900',
    iconWrap: 'bg-red-100 text-red-700',
    bar: 'bg-red-600',
    Icon: XCircle,
  },
  warning: {
    container: 'bg-amber-50 border-amber-200 text-amber-900',
    iconWrap: 'bg-amber-100 text-amber-700',
    bar: 'bg-amber-600',
    Icon: AlertTriangle,
  },
  info: {
    container: 'bg-gold-light/60 border-burgundy/20 text-burgundy-dark',
    iconWrap: 'bg-burgundy/10 text-burgundy',
    bar: 'bg-burgundy',
    Icon: Info,
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // دالة عامة لإظهار إشعار مؤقت بألوان مختلفة حسب نوع العملية
  const showToast = useCallback(
    (message, type = 'info', duration = 3800) => {
      if (!message) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);

      window.setTimeout(() => {
        removeToast(id);
      }, duration);
    },
    [removeToast]
  );

  const toast = {
    success: (msg, duration) => showToast(msg, 'success', duration),
    error: (msg, duration) => showToast(msg, 'error', duration ?? 4500),
    warning: (msg, duration) => showToast(msg, 'warning', duration ?? 4500),
    info: (msg, duration) => showToast(msg, 'info', duration),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {/* حاوية الإشعارات العائمة أسفل/أعلى الشاشة مع دعم اتجاه RTL و LTR */}
      <div
        className="fixed top-5 end-5 z-[100] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none no-print"
        aria-live="polite"
      >
        {toasts.map((item) => {
          const style = TOAST_STYLES[item.type] || TOAST_STYLES.info;
          const Icon = style.Icon;
          return (
            <div
              key={item.id}
              className={`pointer-events-auto relative overflow-hidden flex items-start gap-3 p-3.5 rounded-xl border shadow-lg backdrop-blur-xs toast-slide-in ${style.container}`}
              role="status"
            >
              <span className={`absolute inset-y-0 start-0 w-1 ${style.bar}`} />
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ms-1 ${style.iconWrap}`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-sm font-medium leading-snug flex-1 pt-1 break-words">
                {item.message}
              </p>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="p-1 rounded-md opacity-60 hover:opacity-100 transition cursor-pointer shrink-0"
                aria-label="Close notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
