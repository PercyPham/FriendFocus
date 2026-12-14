import storage from '@/common/storage';
import { logger } from '@/common/logger';
import { findFeedPosts, isRealPost } from './newsfeed_utils';

const RETRY_LABELS = new Set(['try again', 'thử lại']);
const RELOAD_LABELS = new Set(['reload page', 'tải lại trang']);
const MIN_AUTO_RELOAD_GAP_MS = 3 * 60 * 1000;
const LAST_AUTO_RELOAD_KEY = 'friendfocus:last-auto-reload';
const MIN_RETRY_GAP_MS = 2000;
const MAX_CONSECUTIVE_RETRIES = 5;

let lastRetryAt = 0;
let consecutiveRetries = 0;

const findButtonByLabel = (root: ParentNode, labels: Set<string>) =>
  Array.from(root.querySelectorAll<HTMLElement>('[role="button"], button')).find(
    (el) => labels.has(el.textContent?.trim().toLowerCase() ?? '')
  );

const findTryAgainButton = (): HTMLElement | undefined => {
  const errorCards = (findFeedPosts() ?? []).filter((item) => !isRealPost(item));
  for (const card of errorCards) {
    const button = findButtonByLabel(card, RETRY_LABELS);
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

const readLastAutoReload = () => {
  try {
    return Number(sessionStorage.getItem(LAST_AUTO_RELOAD_KEY)) || 0;
  } catch {
    return 0;
  }
};

const writeLastAutoReload = (time: number) => {
  try {
    sessionStorage.setItem(LAST_AUTO_RELOAD_KEY, String(time));
  } catch {
    // Storage blocked: without a record we can't throttle, so the click is skipped
  }
};

let isReloadCheckRunning = false;

// Facebook sometimes replaces the whole feed with a "Reload page" screen; one click per tab every few minutes at most
export const reloadIfFeedCrashed = async () => {
  if (isReloadCheckRunning || window.location.pathname !== '/') return;
  const main = document.querySelector('div[role="main"]');
  const button = main && findButtonByLabel(main, RELOAD_LABELS);
  if (!button) return;

  isReloadCheckRunning = true;
  try {
    if (!(await storage.get(storage.key.isFriendFocus))) return;

    const now = Date.now();
    if (now - readLastAutoReload() < MIN_AUTO_RELOAD_GAP_MS) return;

    writeLastAutoReload(now);
    if (readLastAutoReload() !== now) return;

    logger.info('Feed crashed, clicking "Reload page"');
    button.click();
  } finally {
    isReloadCheckRunning = false;
  }
};
