import type { CleanMode } from '@/common/types';

const OPTIONS: { value: CleanMode; label: string; helper: string }[] = [
  {
    value: 'auto',
    label: 'Automatically',
    helper: 'Your feed is cleaned every time you open Facebook.',
  },
  {
    value: 'ask',
    label: 'Ask each visit',
    helper: 'Facebook shows a small prompt so you choose for that session.',
  },
];

const WHATS_NEW_HELPER =
  "New: choose 'Ask each visit' to decide before your feed is cleaned.";

interface Props {
  value: CleanMode;
  disabled: boolean;
  showNewTag: boolean;
  onChange: (value: CleanMode) => void;
}

export function CleanModeControl({ value, disabled, showNewTag, onChange }: Props) {
  const selected = OPTIONS.find((option) => option.value === value) ?? OPTIONS[0];
  const isNewTagVisible = showNewTag && value !== 'ask';

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const next = OPTIONS.find((option) => option.value !== value);
    if (next) onChange(next.value);
  };

  return (
    <div className='w-full flex flex-col items-center gap-2'>
      <div
        role='radiogroup'
        aria-label='When to clean your feed'
        aria-disabled={disabled}
        onKeyDown={handleKeyDown}
        className='grid grid-cols-2 w-full p-1 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200/70 dark:border-slate-700'
      >
        {OPTIONS.map((option) => {
          const isSelected = option.value === value;
          return (
            <button
              key={option.value}
              type='button'
              role='radio'
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              className={`h-8 rounded-lg text-xs font-bold transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ff-blue focus-visible:ring-offset-1 ${
                isSelected
                  ? 'bg-ff-blue text-white shadow-sm'
                  : 'text-gray-500 dark:text-slate-400 enabled:hover:text-gray-800 dark:enabled:hover:text-slate-200 enabled:cursor-pointer'
              }`}
            >
              {option.label}
              {isNewTagVisible && option.value === 'ask' && (
                <span className='ml-1.5 px-1 py-px rounded bg-ff-blue text-white text-[9px] font-bold uppercase tracking-wide align-middle'>
                  New
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className='text-[11px] leading-snug text-gray-500 dark:text-slate-400 text-center px-2'>
        {isNewTagVisible ? WHATS_NEW_HELPER : selected.helper}
      </p>
    </div>
  );
}
