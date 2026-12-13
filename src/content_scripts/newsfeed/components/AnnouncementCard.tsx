import { useEffect, useId, useRef } from 'react';
import LogoMark from '../../shared/components/LogoMark';
import type { AnnouncementCardState } from './useAnnouncementCard';

interface Props {
  state: Exclude<AnnouncementCardState, 'hidden'>;
  bottomOffset: number;
  onAnswer: (switchToAsk: boolean) => void;
}

const CARD_SHADOW = 'var(--ff-shadow-card)';

export default function AnnouncementCard({ state, bottomOffset, onAnswer }: Props) {
  const cardRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onAnswerRef = useRef(onAnswer);
  onAnswerRef.current = onAnswer;

  useEffect(() => {
    if (state !== 'card') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const isFocusInCard = cardRef.current?.contains(event.composedPath()[0] as Node);
      const isNothingFocused = document.activeElement === document.body;
      if (!isFocusInCard && !isNothingFocused) return;
      event.stopPropagation();
      onAnswerRef.current(false);
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [state]);

  if (state === 'confirmation') {
    return (
      <div
        role='status'
        style={{ bottom: bottomOffset, boxShadow: CARD_SHADOW }}
        className='fixed left-5 flex items-center gap-2.5 px-3.5 py-3 rounded-2xl bg-ff-ink border border-ff-line font-ff text-sm font-medium text-ff-text ff-fade-in'
      >
        <span className='flex items-center justify-center w-6 h-6 shrink-0 rounded-md bg-ff-blue text-white'>
          <LogoMark className='w-[14px] h-[14px]' />
        </span>
        Done. Next time, I'll ask first.
      </div>
    );
  }

  return (
    <div
      ref={cardRef}
      role='dialog'
      aria-labelledby={titleId}
      style={{ bottom: bottomOffset, boxShadow: CARD_SHADOW }}
      className='fixed left-5 w-[340px] p-4 rounded-2xl bg-ff-ink border border-ff-line font-ff ff-drop-in'
    >
      <div className='flex items-start gap-3'>
        <span className='flex items-center justify-center w-8 h-8 shrink-0 rounded-lg bg-ff-blue text-white'>
          <LogoMark className='w-[18px] h-[18px]' />
        </span>
        <div className='flex-1 pt-0.5'>
          <span className='inline-block px-1.5 py-0.5 mb-1.5 rounded-md bg-ff-blue text-white text-[11px] font-bold uppercase tracking-wide'>
            New
          </span>
          <p id={titleId} className='text-sm leading-snug text-ff-text'>
            Friend Focus can now ask before cleaning, so posts you want to read don't vanish.
          </p>
        </div>
        <button
          type='button'
          aria-label='Close'
          onClick={() => onAnswer(false)}
          className='-mt-2 -mr-2 flex items-center justify-center w-11 h-11 shrink-0 rounded-xl text-ff-subtext hover:text-ff-text text-lg cursor-pointer transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-ff-blue'
        >
          ✕
        </button>
      </div>
      <div className='flex gap-2 mt-3'>
        <button
          type='button'
          onClick={() => onAnswer(true)}
          className='flex-1 h-11 px-4 rounded-xl bg-ff-blue hover:bg-ff-blue-hover text-white text-sm font-semibold cursor-pointer transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ff-text'
        >
          Ask me each visit
        </button>
        <button
          type='button'
          onClick={() => onAnswer(false)}
          className='h-11 px-4 rounded-xl border border-ff-line text-ff-text text-sm font-semibold hover:bg-ff-line cursor-pointer transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ff-blue'
        >
          Keep always
        </button>
      </div>
    </div>
  );
}
