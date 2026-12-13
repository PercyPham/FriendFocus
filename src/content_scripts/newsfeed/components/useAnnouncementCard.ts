import { useEffect, useState } from 'react';
import storage from '@/common/storage';
import { Announcement, isAnnouncementActive } from '@/common/announcement';
import { sendMessage } from '@/common/background_contract/client';
import type { CleanMode } from '@/common/types';
import { findFeedsParent, waitTillExists } from '../newsfeed_utils';
import { pinVisitChoice } from '../feed_session';

const SHOW_DELAY_MS = 3000;
const CONFIRMATION_MS = 3000;
const FEED_WAIT_TIMEOUT_MS = 15000;

export type AnnouncementCardState = 'hidden' | 'card' | 'confirmation';

const useAnnouncement = () => {
  const [record, setRecord] = useState<Announcement | undefined>();
  const [isLoaded, setIsLoaded] = useState(false);
  useEffect(() => {
    const update = (value: Announcement | undefined) => {
      setRecord(value);
      setIsLoaded(true);
    };
    storage.get(storage.key.announcement).then(update);
    return storage.onChange(storage.key.announcement, update);
  }, []);
  return { record, isLoaded };
};

export function useAnnouncementCard(cleanMode: CleanMode) {
  const { record, isLoaded } = useAnnouncement();
  const [state, setState] = useState<AnnouncementCardState>('hidden');

  const isEligible =
    isLoaded && isAnnouncementActive(record) && !record.cardSeen && cleanMode === 'auto';

  useEffect(() => {
    if (!isEligible) {
      setState((current) => (current === 'card' ? 'hidden' : current));
      return;
    }

    let isCancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    waitTillExists('Newsfeed', findFeedsParent, FEED_WAIT_TIMEOUT_MS).then((feed) => {
      if (isCancelled || !feed) return;
      timer = setTimeout(() => setState('card'), SHOW_DELAY_MS);
    });
    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [isEligible]);

  useEffect(() => {
    if (state !== 'confirmation') return;
    const timer = setTimeout(() => setState('hidden'), CONFIRMATION_MS);
    return () => clearTimeout(timer);
  }, [state]);

  const answer = (switchToAsk: boolean) => {
    if (switchToAsk) pinVisitChoice();
    setState(switchToAsk ? 'confirmation' : 'hidden');
    sendMessage('ANSWER_ANNOUNCEMENT_CARD', { switchToAsk });
  };

  return { state, answer };
}
