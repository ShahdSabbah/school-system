import { X } from 'lucide-react';

// نافذة منبثقة موحدة لإضافة وتعديل السجلات
export default function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso/50 backdrop-blur-xs">
      <div className={`bg-white rounded-xl shadow-2xl w-full ${maxWidth} border border-cream-dark overflow-hidden`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-cream-dark bg-cream/60">
          <h3 className="font-heading text-lg font-bold text-espresso">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-espresso-muted hover:bg-cream-dark hover:text-espresso transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
