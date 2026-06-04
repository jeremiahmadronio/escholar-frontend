import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';

interface AutocompleteInputProps {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
}

/** Text input with a filterable dropdown suggestion list. */
const AutocompleteInput = ({
  label,
  required = false,
  value,
  onChange,
  options,
  placeholder = '',
  maxLength = 150,
  disabled = false,
}: AutocompleteInputProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return options.slice(0, 12);
    return options.filter((opt) => opt.toLowerCase().includes(q)).slice(0, 15);
  }, [options, value]);

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between mb-1">
        <label className="block text-xs font-medium text-slate-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <span className="text-[11px] text-slate-400">
          {value.length}/{maxLength}
        </span>
      </div>

      <div className="relative">
        <input
          type="text"
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          className="w-full pl-3 pr-8 py-1.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:opacity-60 transition-all"
        />
        {value && !disabled && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setIsOpen(true);
            }}
            aria-label={`Clear ${label}`}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {isOpen && !disabled && (
        <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 bg-white border border-slate-300 rounded-xl shadow-lg p-1.5 max-h-48 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-500">
              Using custom entry:{' '}
              <strong className="text-slate-800">{value.trim()}</strong>
            </p>
          ) : (
            filtered.map((item) => {
              const isSelected =
                value.trim().toLowerCase() === item.toLowerCase();
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    onChange(item);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-md text-xs sm:text-sm text-left transition-colors ${
                    isSelected
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{item}</span>
                  {isSelected && <Check size={14} className="shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default AutocompleteInput;
