import { useEffect, useRef } from 'react';
import LogoMark from '../../shared/components/LogoMark';
import type { VisitChoice } from '../feed_session';

const SCROLL_SKIP_THRESHOLD_PX = 40;

interface Props {
  onChoose: (choice: VisitChoice, cardRect: DOMRect) => void;
}

export default function CleanPrompt({ onChoose }: Props) {
  const cardRef = useRef<HTMLDivElement>(null);
  const cleanButtonRef = useRef<HTMLButtonElement>(null);
  const isChosen = useRef(false);

  const choose = (choice: VisitChoice) => {
    if (isChosen.current || !cardRef.current) return;
    isChosen.current = true;
    onChoose(choice, cardRef.current.getBoundingClientRect());
  };
  const chooseRef = useRef(choose);
  chooseRef.current = choose;

  useEffect(() => {
    cleanButtonRef.current?.focus({ preventScroll: true });

    const startScrollY = window.scrollY;
    const handleScroll = () => {
      if (Math.abs(window.scrollY - startScrollY) > SCROLL_SKIP_THRESHOLD_PX) {
        chooseRef.current('show-all');
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      chooseRef.current('show-all');
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, []);

  return (
    <>
      <button
        type='button'
        aria-label='Skip cleaning for this visit'
        onClick={() => choose('show-all')}
        className='fixed inset-0 w-full h-full bg-black/28 cursor-default ff-fade-in focus:outline-none'
      />
      <div
        ref={cardRef}
        role='dialog'
        aria-label='Clean your feed?'
        style={{ boxShadow: 'var(--ff-shadow-card)' }}
        className='fixed top-24 left-0 right-0 mx-auto w-fit flex items-center gap-3 p-2 pl-3 rounded-2xl bg-ff-ink border border-ff-line font-ff ff-drop-in'
      >
        <span className='flex items-center justify-center w-8 h-8 shrink-0 rounded-lg bg-ff-blue text-white'>
          <LogoMark className='w-[18px] h-[18px]' />
        </span>
        <span className='flex-1 text-[15px] font-semibold text-ff-text whitespace-nowrap'>
          Clean your feed?
        </span>
        <button
          ref={cleanButtonRef}
          type='button'
          onClick={() => choose('clean')}
          className='h-11 px-5 rounded-xl bg-ff-blue hover:bg-ff-blue-hover text-white text-[15px] font-semibold cursor-pointer transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ff-text'
        >
          Clean
        </button>
      </div>
    </>
  );
}
