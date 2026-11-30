import { ReactNode, useState } from 'react';
import { ChevronDown, Check, Plus } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';

export const CUSTOM_CATEGORY = '__custom';

interface Props {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  /** Adds a "+ Custom category" entry that selects CUSTOM_CATEGORY. */
  allowCustom?: boolean;
  /** Classes for the closed box, so it matches the surrounding form. */
  triggerClassName?: string;
  /** Optional icon shown at the left of the closed box. */
  icon?: ReactNode;
  labelId?: string;
  placeholder?: string;
  /** Adds a first entry (e.g. "All Categories") with this value/label, for filters. */
  allOption?: { value: string; label: string };
  /** Which edge of the box the list lines up with. */
  align?: 'start' | 'end';
  /** The list is at least this wide, so it stays usable under a narrow box. */
  minListWidth?: string;
}

/** A dropdown whose list opens in columns (2 on phones, 3 on wider screens) instead of one long list. */
export function CategoryDropdown({ value, onChange, options, allowCustom, triggerClassName = '', icon, labelId, placeholder = 'Choose a category', allOption, align = 'start', minListWidth = '0px' }: Props) {
  const [open, setOpen] = useState(false);
  const isAll = !!allOption && value === allOption.value;
  const list = value && value !== CUSTOM_CATEGORY && !isAll && !options.includes(value) ? [value, ...options] : options;
  const shown = value === CUSTOM_CATEGORY ? 'Custom category' : isAll ? allOption!.label : value;

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-labelledby={labelId}
          aria-expanded={open}
          className={`w-full flex items-center gap-2 text-left cursor-pointer ${triggerClassName} ${open ? 'ring-2 ring-purple-500/40 border-purple-400' : ''}`}
        >
          {icon}
          <span className={`flex-1 truncate ${shown ? 'text-gray-900' : 'text-gray-400'}`}>{shown || placeholder}</span>
          <ChevronDown className={`w-4 h-4 shrink-0 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        sideOffset={6}
        collisionPadding={{ top: 72, bottom: 88, left: 8, right: 8 }}
        className="p-1.5 bg-white rounded-xl shadow-lg border-gray-200"
        style={{ width: `max(var(--radix-popover-trigger-width), ${minListWidth})`, maxWidth: 'calc(100vw - 16px)' }}
      >
        <div role="listbox" aria-labelledby={labelId} className="grid grid-cols-2 sm:grid-cols-3 gap-0.5 max-h-64 overflow-y-auto">
          {allOption && (
            <button
              type="button"
              role="option"
              aria-selected={isAll}
              onClick={() => pick(allOption.value)}
              className={`col-span-full flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm text-left transition-colors ${
                isAll ? 'bg-purple-50 text-purple-700 font-medium' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className="flex-1">{allOption.label}</span>
              {isAll && <Check className="w-3.5 h-3.5 shrink-0" />}
            </button>
          )}
          {list.map((c) => {
            const on = c === value;
            return (
              <button
                key={c}
                type="button"
                role="option"
                aria-selected={on}
                onClick={() => pick(c)}
                title={c}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm text-left transition-colors ${
                  on ? 'bg-purple-50 text-purple-700 font-medium' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span className="truncate flex-1">{c}</span>
                {on && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
          {list.length === 0 && <p className="col-span-full px-2 py-2 text-xs text-gray-400">Loading categories…</p>}
          {allowCustom && (
            <button
              type="button"
              role="option"
              aria-selected={value === CUSTOM_CATEGORY}
              onClick={() => pick(CUSTOM_CATEGORY)}
              className={`col-span-full mt-1 flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-dashed text-sm font-medium transition-colors ${
                value === CUSTOM_CATEGORY ? 'border-purple-400 bg-purple-50 text-purple-700' : 'border-gray-300 text-purple-600 hover:bg-purple-50'
              }`}
            >
              <Plus className="w-4 h-4" /> Custom category
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
