import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';

interface SearchableStopDropdownProps {
  id: string;
  label: string;
  icon: React.ReactNode;
  value: string;
  options: string[];
  placeholder: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

export const SearchableStopDropdown: React.FC<SearchableStopDropdownProps> = ({
  id,
  label,
  icon,
  value,
  options,
  placeholder,
  disabled = false,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
    }
  }, [isOpen]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((stop) => stop.toLowerCase().includes(q));
  }, [options, query]);

  const handleSelect = (stop: string) => {
    onChange(stop);
    setIsOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <label
        htmlFor={id}
        className="text-xs font-semibold text-[#0B1F3A] flex items-center gap-1.5"
      >
        {icon}
        <span>{label}</span>
      </label>

      <div className="relative flex items-center">
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          className={`w-full min-h-[48px] pl-3.5 pr-16 py-2.5 rounded-xl bg-white border text-left text-sm font-medium transition-colors flex items-center justify-between cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
            isOpen
              ? 'border-teal-600 ring-2 ring-teal-500/20 text-[#0B1F3A]'
              : 'border-slate-300 hover:border-slate-400 text-[#0B1F3A]'
          }`}
        >
          <span className={`truncate ${value ? 'text-[#0B1F3A]' : 'text-slate-400'}`}>
            {value || placeholder}
          </span>
        </button>

        <div className="absolute right-2 flex items-center gap-1">
          {value && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              aria-label={`Clear ${label}`}
              className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-[#0B1F3A] hover:bg-slate-100 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={() => setIsOpen((prev) => !prev)}
            aria-label={`Toggle ${label} list`}
            className="min-h-[36px] min-w-[32px] rounded-lg text-slate-500 flex items-center justify-center cursor-pointer"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div
          role="listbox"
          aria-label={`${label} options`}
          className="absolute left-0 right-0 z-30 mt-1.5 bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden"
        >
          <div className="p-2.5 border-b border-slate-100 bg-[#F8FBFF]">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type to search bus stops..."
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl bg-white border border-slate-200 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            <button
              type="button"
              role="option"
              aria-selected={value === ''}
              onClick={() => handleSelect('')}
              className={`w-full min-h-[44px] px-4 py-2 text-left text-sm flex items-center justify-between transition-colors cursor-pointer ${
                value === ''
                  ? 'bg-[#EBF3FB] text-teal-800 font-semibold'
                  : 'text-slate-600 hover:bg-[#F4F8FC]'
              }`}
            >
              <span>Select Stop</span>
            </button>
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-4 text-sm text-slate-500 text-center">
                {options.length === 0
                  ? 'No bus stops loaded from server yet.'
                  : `No bus stops matching "${query}".`}
              </div>
            ) : (
              filteredOptions.map((stop) => {
                const isSelected = stop === value;
                return (
                  <button
                    key={stop}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(stop)}
                    className={`w-full min-h-[44px] px-4 py-2 text-left text-sm flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EBF3FB] text-teal-800 font-semibold'
                        : 'text-[#0B1F3A] hover:bg-[#F4F8FC]'
                    }`}
                  >
                    <span className="truncate">{stop}</span>
                    {isSelected && (
                      <span className="text-xs font-semibold text-teal-700 shrink-0 ml-2">
                        Selected
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
