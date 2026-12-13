import { useEffect, useId, useState } from 'react';
import { sendMessage } from '@/common/background_contract/client';
import LogoMark from '../../shared/components/LogoMark';

const IDLE_FADE_DELAY_MS = 3000;
const TIP_DURATION_MS = 6000;

interface Props {
  isCleaned: boolean;
  hiddenCount: number;
  showTip: boolean;
  tipBottomOffset: number;
  onToggle: () => void;
}

const markTipSeen = () => sendMessage('MARK_FEED_SWITCH_TIP_SEEN');

function SwitchTip({ id, bottomOffset }: { id: string; bottomOffset: number }) {
  return (
    <div
      id={id}
      role='tooltip'
      style={{ bottom: bottomOffset, boxShadow: 'var(--ff-shadow-card)' }}
      className='fixed left-5 px-3 py-2 rounded-xl bg-ff-ink border border-ff-line font-ff text-[13px] font-medium text-ff-text whitespace-nowrap ff-fade-in'
    >
      Tap to clean or show all, anytime.
      <span
        aria-hidden='true'
        style={{ transform: 'rotate(45deg)' }}
        className='absolute -bottom-[6px] left-5 w-2.5 h-2.5 bg-ff-ink border-r border-b border-ff-line'
      />
    </div>
  );
}

const useTip = (showTip: boolean) => {
  const [isDismissed, setIsDismissed] = useState(false);
  const isTipVisible = showTip && !isDismissed;

  useEffect(() => {
    if (!isTipVisible) return;
    const timer = setTimeout(() => {
      setIsDismissed(true);
      markTipSeen();
    }, TIP_DURATION_MS);
    return () => clearTimeout(timer);
  }, [isTipVisible]);

  const dismissTip = () => {
    if (!isTipVisible) return;
    setIsDismissed(true);
    markTipSeen();
  };

  return { isTipVisible, dismissTip };
};

const describe = (isCleaned: boolean, hiddenCount: number) => {
  if (!isCleaned) return "Show all";
  return `Noise hidden: ${hiddenCount.toLocaleString()}`;
};

export default function FeedSwitch({
  isCleaned,
  hiddenCount,
  showTip,
  tipBottomOffset,
  onToggle,
}: Props) {
  const tipId = useId();
  const { isTipVisible, dismissTip } = useTip(showTip);
  const [isHovered, setIsHovered] = useState(false);
  const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);
  const [isIdle, setIsIdle] = useState(false);

  const isActive = isHovered || isKeyboardFocused;
  const label = describe(isCleaned, hiddenCount);

  useEffect(() => {
    if (isActive) {
      setIsIdle(false);
      return;
    }
    const timer = setTimeout(() => setIsIdle(true), IDLE_FADE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isActive, isCleaned]);

  return (
    <>
    {isTipVisible && <SwitchTip id={tipId} bottomOffset={tipBottomOffset} />}
    <div
      className='fixed left-5 bottom-5 flex items-center gap-2 font-ff transition-opacity duration-300'
      style={{ opacity: isIdle && !isTipVisible ? 0.55 : 1 }}
    >
      <button
        type='button'
        role='switch'
        aria-checked={isCleaned}
        aria-label={`Friend Focus: ${label}`}
        aria-describedby={isTipVisible ? tipId : undefined}
        onClick={() => {
          dismissTip();
          onToggle();
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={(event) =>
          setIsKeyboardFocused(event.currentTarget.matches(':focus-visible'))
        }
        onBlur={() => setIsKeyboardFocused(false)}
        style={{ boxShadow: 'var(--ff-shadow-raised)' }}
        className={`relative w-[52px] h-[30px] shrink-0 rounded-full border border-ff-line cursor-pointer transition-colors duration-200 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ff-blue ${
          isCleaned ? 'bg-ff-blue' : 'bg-ff-track-off'
        }`}
      >
        <span
          style={{ left: isCleaned ? 24 : 2, transition: 'left 200ms ease' }}
          className={`absolute top-[2px] w-6 h-6 rounded-full bg-white flex items-center justify-center ${
            isCleaned ? 'text-ff-blue' : 'text-ff-subtext'
          }`}
        >
          <LogoMark className='w-[14px] h-[14px]' />
        </span>
        {!isCleaned && (
          <span className='absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-ff-amber border-2 border-ff-ink' />
        )}
      </button>

      {isHovered && (
        <span
          aria-hidden='true'
          className='px-2.5 py-1.5 rounded-lg bg-ff-ink border border-ff-line text-xs font-medium text-ff-text whitespace-nowrap ff-fade-in'
        >
          {label}
        </span>
      )}
    </div>
    </>
  );
}
