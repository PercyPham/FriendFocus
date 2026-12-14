import { logger } from '@/common/logger';
import { findFeedPosts, isRealPost } from './newsfeed_utils';

const RETRY_LABELS = new Set(['try again', 'thử lại']);
const MIN_RETRY_GAP_MS = 2000;
const MAX_CONSECUTIVE_RETRIES = 5;

let lastRetryAt = 0;
let consecutiveRetries = 0;

const findTryAgainButton = (): HTMLElement | undefined => {
  const errorCards = (findFeedPosts() ?? []).filter((item) => !isRealPost(item));
  for (const card of errorCards) {
    const button = Array.from(
      card.querySelectorAll<HTMLElement>('[role="button"], button')
    ).find((el) => RETRY_LABELS.has(el.textContent?.trim().toLowerCase() ?? ''));
    if (button) return button;
  }
  return undefined;
};

export const retryFeedErrorIfShown = () => {
  const button = findTryAgainButton();
  if (!button) {
    consecutiveRetries = 0;
    return;
  }

  const now = Date.now();
  if (now - lastRetryAt < MIN_RETRY_GAP_MS) return;
  if (consecutiveRetries >= MAX_CONSECUTIVE_RETRIES) return;

  lastRetryAt = now;
  consecutiveRetries++;
  logger.info(
    `Feed error card found, clicking "Try again" (${consecutiveRetries}/${MAX_CONSECUTIVE_RETRIES})`
  );
  button.click();
};
