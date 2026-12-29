import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';

// قائمة منسدلة قابلة للبحث الفوري وغير حساسة لحالة الأحرف (Case-insensitive)
export default function SearchableSelect({
  options = [],
  value,
  onChange,
  placeholder = 'Select...',
  searchPlaceholder = 'Type to search...',
  emptyText = 'No matches found',
  required = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  // إغلاق القائمة تلقائياً عند الضغط خارجها
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = useMemo(
    () => options.find((opt) => String(opt.value) === String(value)) || null,
    [options, value]
  );

  // تصفية الخيارات بدون حساسية لحالة الأحرف على الاسم أو النص الفرعي (مثل البريد الإلكتروني)
  const filteredOptions = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return options;
    return options.filter((opt) => {
      const label = (opt.label || '').toLowerCase();
      const sublabel = (opt.sublabel || '').toLowerCase();
      return label.includes(term) || sublabel.includes(term);
    });
  }, [options, query]);

  const handleSelect = (optionValue) => {
    onChange(String(optionValue));
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={wrapperRef} className="relative">
      {/* حقل مخفي لدعم التحقق التلقائي required داخل النماذج */}
      {required && (
        <input
          type="text"
          tabIndex={-1}
          required
          value={value || ''}
          onChange={() => {}}
          className="sr-only"
          aria-hidden="true"
        />
      )}

      <div
        onClick={() => {
          setOpen((prev) => !prev);
          window.setTimeout(() => inputRef.current?.focus(), 0);
        }}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border bg-white text-sm cursor-pointer transition ${
          open ? 'border-burgundy ring-2 ring-burgundy/20' : 'border-cream-dark hover:border-burgundy/40'
        }`}
      >
        <span className={`truncate ${selectedOption ? 'text-espresso' : 'text-espresso-muted'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          {selectedOption && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setQuery('');
              }}
              className="p-0.5 rounded text-espresso-muted hover:text-burgundy hover:bg-cream"
              aria-label="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown
            className={`w-4 h-4 text-espresso-muted transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </div>
      </div>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full rounded-xl border border-cream-dark bg-white shadow-lg overflow-hidden">
          <div className="p-2 border-b border-cream-dark bg-cream/40">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-espresso-muted absolute start-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full ps-8 pe-3 py-1.5 rounded-lg border border-cream-dark bg-white text-sm focus:outline-none focus:ring-2 focus:ring-burgundy/25"
              />
            </div>
          </div>

          <ul className="max-h-56 overflow-y-auto divide-y divide-cream-dark/40">
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-espresso-muted">
                {emptyText}
              </li>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <li
                    key={opt.value}
                    onClick={() => handleSelect(opt.value)}
                    className={`px-3 py-2 text-sm cursor-pointer transition ${
                      isSelected
                        ? 'bg-burgundy/10 text-burgundy font-semibold'
                        : 'text-espresso hover:bg-cream'
                    }`}
                  >
                    <p className="truncate">{opt.label}</p>
                    {opt.sublabel && (
                      <p className="text-[11px] text-espresso-muted truncate" dir="ltr">
                        {opt.sublabel}
                      </p>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
