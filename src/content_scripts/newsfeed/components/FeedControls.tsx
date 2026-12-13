import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import storage from '@/common/storage';
import { chooseForVisit, feedSession, VisitChoice } from '../feed_session';
import CleanPrompt from './CleanPrompt';
import FeedSwitch from './FeedSwitch';
import AnnouncementCard from './AnnouncementCard';
import { useAnnouncementCard } from './useAnnouncementCard';

const MORPH_DURATION_MS = 400;
const SWITCH_SIZE = { width: 52, height: 30, inset: 20 };
const STACK_GAP = 12;
const ABOVE_SWITCH_OFFSET = SWITCH_SIZE.inset + SWITCH_SIZE.height + STACK_GAP;

const useStatusIndicatorVisible = () => {
  const [isVisible, setIsVisible] = useState(true);
  useEffect(() => {
    const update = (value: boolean | undefined) => setIsVisible(value ?? true);
    storage.get(storage.key.isStatusIndicatorVisible).then(update);
    return storage.onChange(storage.key.isStatusIndicatorVisible, update);
  }, []);
  return isVisible;
};

const useFeedSwitchTipSeen = () => {
  const [isSeen, setIsSeen] = useState(true);
  useEffect(() => {
    const update = (value: boolean | undefined) => setIsSeen(value ?? false);
    storage.get(storage.key.feedSwitchTipSeen).then(update);
    return storage.onChange(storage.key.feedSwitchTipSeen, update);
  }, []);
  return isSeen;
};

function CardToSwitchMorph({ from, onDone }: { from: DOMRect; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!element || reduceMotion) {
      onDone();
      return;
    }

    const to = {
      left: SWITCH_SIZE.inset,
      top: window.innerHeight - SWITCH_SIZE.inset - SWITCH_SIZE.height,
      width: SWITCH_SIZE.width,
      height: SWITCH_SIZE.height,
    };
    const animation = element.animate(
      [
        { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, borderRadius: '16px' },
        { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px`, borderRadius: '15px' },
      ],
      { duration: MORPH_DURATION_MS, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' }
    );
    animation.onfinish = onDone;
    return () => animation.cancel();
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden='true'
      style={{ left: from.left, top: from.top, width: from.width, height: from.height }}
      className='fixed rounded-2xl bg-ff-ink border border-ff-line'
    />
  );
}

export default function FeedControls() {
  const phase = useStore(feedSession, (state) => state.phase);
  const cleanMode = useStore(feedSession, (state) => state.cleanMode);
  const hiddenCount = useStore(feedSession, (state) => state.hiddenCount);
  const isStatusIndicatorVisible = useStatusIndicatorVisible();
  const isTipSeen = useFeedSwitchTipSeen();
  const announcement = useAnnouncementCard(cleanMode);
  const [morphFrom, setMorphFrom] = useState<DOMRect | null>(null);
  const [isTipRequested, setIsTipRequested] = useState(false);

  const handleChoose = (choice: VisitChoice, cardRect: DOMRect) => {
    setMorphFrom(cardRect);
    chooseForVisit(choice);
  };

  const handleMorphDone = () => {
    setMorphFrom(null);
    setIsTipRequested(true);
  };

  if (morphFrom) {
    return <CardToSwitchMorph from={morphFrom} onDone={handleMorphDone} />;
  }

  if (phase === 'asking') return <CleanPrompt onChoose={handleChoose} />;

  if (phase !== 'clean' && phase !== 'show-all') return null;

  const isSwitchVisible = cleanMode === 'ask' || isStatusIndicatorVisible;
  const isCleaned = phase === 'clean';
  const showTip =
    isSwitchVisible &&
    isTipRequested &&
    cleanMode === 'ask' &&
    !isTipSeen &&
    announcement.state === 'hidden';

  return (
    <>
      {isSwitchVisible && (
        <FeedSwitch
          isCleaned={isCleaned}
          hiddenCount={hiddenCount}
          showTip={showTip}
          tipBottomOffset={ABOVE_SWITCH_OFFSET}
          onToggle={() => chooseForVisit(isCleaned ? 'show-all' : 'clean')}
        />
      )}
      {announcement.state !== 'hidden' && (
        <AnnouncementCard
          state={announcement.state}
          bottomOffset={isSwitchVisible ? ABOVE_SWITCH_OFFSET : SWITCH_SIZE.inset}
          onAnswer={announcement.answer}
        />
      )}
    </>
  );
}
