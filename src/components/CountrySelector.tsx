import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { COUNTRIES, CountryOption, getCountryByCode } from '../data/countries';

interface CountrySelectorProps {
  value: string; // ISO country code
  onChange: (country: CountryOption) => void;
  showDialCode?: boolean;
  compact?: boolean;
}

export const CountrySelector: React.FC<CountrySelectorProps> = ({
  value,
  onChange,
  showDialCode = true,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const selected = getCountryByCode(value);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dialCode.includes(q)
    );
  }, [search]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center justify-between gap-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm hover:border-[#FF3B5C] transition-colors ${
          compact ? 'h-11 px-3 min-w-[118px]' : 'w-full h-11 px-3.5'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className="text-base leading-none shrink-0">{selected.flag}</span>
          <span className="truncate font-medium">
            {compact ? selected.dialCode : `${selected.name}${showDialCode ? ` (${selected.dialCode})` : ''}`}
          </span>
        </span>
        <ChevronDown size={15} className="text-zinc-400 shrink-0" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-12 z-50 w-72 sm:w-80 rounded-2xl bg-white dark:bg-[#16161B] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
            <div className="p-2.5 border-b border-zinc-200 dark:border-zinc-800">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search country or +code..."
                  className="w-full h-9 pl-8 pr-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs focus:outline-none"
                />
              </div>
            </div>
            <div className="max-h-60 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/60">
              {filtered.length === 0 ? (
                <p className="p-4 text-center text-xs text-zinc-500">No countries found.</p>
              ) : (
                filtered.map((c) => {
                  const isSelected = c.code === selected.code;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => {
                        onChange(c);
                        setOpen(false);
                        setSearch('');
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-900 text-left ${
                        isSelected ? 'bg-[#FF3B5C]/10 text-[#FF3B5C] font-semibold' : ''
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="text-base leading-none shrink-0">{c.flag}</span>
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0 font-mono-nums text-zinc-500">
                        <span>{c.dialCode}</span>
                        {isSelected && <Check size={13} className="text-[#FF3B5C]" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
