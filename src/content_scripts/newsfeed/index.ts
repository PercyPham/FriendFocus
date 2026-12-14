import storage, { getCleanMode } from '@/common/storage';
import {
  countHiddenItems,
  preloadFeedData,
  setFeedCleaned,
  updateFriendFocus,
} from './newsfeed_service';
import {
  findFeedsParent,
  findStoriesParent,
  waitTillExists,
} from './newsfeed_utils';
import { FB_CHANGED_EVENT } from '@/common/constants';
import { logger } from '@/common/logger';
import {
  showFeedControls,
  hideFeedControls,
} from './components/OverlayManager';
import {
  feedSession,
  FeedPhase,
  resetVisitChoiceForSettingChange,
  resolveFeedPhase,
} from './feed_session';
import { reloadIfFeedCrashed, retryFeedErrorIfShown } from './feed_error_retry';

logger.info('Loaded: newsfeed/index.ts');

const isFbNewsfeedPage = () => {
  const url = new URL(window.location.href);
  return url.hostname === 'www.facebook.com' && url.pathname === '/';
};

logger.debug('> isFbNewsfeedPage:', isFbNewsfeedPage());

/**
 * Detects changes in the number of direct children of a target element.
 * @param {HTMLElement} targetElement - The element to observe.
 */
function observeChildChanges(
  targetName: string,
  targetElement: Element,
  callback: () => void
) {
  let previousChildCount = targetElement.children.length;

  // 2. Create an instance of the observer with the callback
  const observer = new MutationObserver((mutationsList, _observer) => {
    // We only care about mutations that affect the child list
    for (const mutation of mutationsList) {
      if (mutation.type === 'childList') {
        const currentChildCount = targetElement.children.length;

        if (currentChildCount !== previousChildCount) {
          logger.debug(
            `[${targetName}] Child count changed! ${previousChildCount} -> ${currentChildCount}`
          );

          // You can put your specific action here (e.g., re-run a function)
          callback();

          // Update the count for the next change
          previousChildCount = currentChildCount;
        }
      }
    }
  });

  // 3. Define the configuration for the observer
  const config = {
    childList: true, // required to detect addition/removal of nodes
    subtree: false, // set to true if you want to detect changes in children of children
  };

  // 4. Start observing the target element
  observer.observe(targetElement, config);
  logger.debug(
    `[${targetName}] MutationObserver started on the target element.`
  );

  // Optional: Return the observer instance so it can be stopped later
  return observer;
}

// Observer lifecycle management
let newsfeedParent: Element | undefined = undefined;
let newsfeedObserver: MutationObserver | undefined = undefined;
let storiesParent: Element | undefined = undefined;
let storiesObserver: MutationObserver | undefined = undefined;

async function startTask() {
  if (!isFbNewsfeedPage()) return;

  const startNewsfeedObserver = async () => {
    if (!newsfeedObserver) {
      logger.debug('> starting newsfeedObserver');
      [newsfeedParent, newsfeedObserver] = await findAndObserve(
        'Newsfeed',
        findFeedsParent
      );
      return;
    }

    const isNewsfeedObserverValid =
      newsfeedParent && document.body.contains(newsfeedParent);

    if (isNewsfeedObserverValid) return;

    logger.debug('> newsfeedObserver is invalid, reseting newsfeedObserver');

    newsfeedObserver?.disconnect();
    newsfeedParent = undefined;
    newsfeedObserver = undefined;

    [newsfeedParent, newsfeedObserver] = await findAndObserve(
      'Newsfeed',
      findFeedsParent
    );
  };

  const startStoriesObserver = async () => {
    if (!storiesObserver) {
      logger.debug('> starting storiesObserver');
      [storiesParent, storiesObserver] = await findAndObserve(
        'Stories',
        findStoriesParent
      );
      return;
    }

    const isStoriesObserverValid =
      storiesParent && document.body.contains(storiesParent);

    if (isStoriesObserverValid) return;

    logger.debug('> storiesObserver is invalid, reseting storiesObserver');

    storiesObserver?.disconnect();
    storiesParent = undefined;
    storiesObserver = undefined;

    [storiesParent, storiesObserver] = await findAndObserve(
      'Stories',
      findStoriesParent
    );
  };

  await Promise.all([startNewsfeedObserver(), startStoriesObserver()]);
}

async function runCleaning() {
  if (feedSession.getState().phase !== 'clean') return;
  retryFeedErrorIfShown();
  await updateFriendFocus();
  feedSession.setState({ hiddenCount: countHiddenItems() });
}

let startTaskInFlight: Promise<void> | undefined;

function ensureTasks() {
  startTaskInFlight ??= startTask().finally(() => {
    startTaskInFlight = undefined;
  });
  return startTaskInFlight;
}

async function findAndObserve(
  targetName: string,
  elementFinder: () => Element | undefined
): Promise<[Element, MutationObserver] | [undefined, undefined]> {
  const element = await waitTillExists(targetName, elementFinder);
  if (!element) return [undefined, undefined];
  const observer = observeChildChanges(targetName, element, runCleaning);
  runCleaning();
  return [element, observer];
}

function stopTasks() {
  if (newsfeedObserver) {
    newsfeedObserver.disconnect();
    newsfeedObserver = undefined;
    logger.debug('> Newsfeed observer stopped');
  }

  if (storiesObserver) {
    storiesObserver.disconnect();
    storiesObserver = undefined;
    logger.debug('> Stories observer stopped');
  }
}

function applyPhase(phase: FeedPhase) {
  logger.debug(`applyPhase: ${phase}`);
  switch (phase) {
    case 'idle':
      stopTasks();
      setFeedCleaned(false);
      hideFeedControls();
      break;
    case 'asking':
    case 'show-all':
      stopTasks();
      setFeedCleaned(false);
      showFeedControls();
      break;
    case 'clean':
      setFeedCleaned(true);
      feedSession.setState({ hiddenCount: countHiddenItems() });
      showFeedControls();
      ensureTasks();
      break;
  }
}

feedSession.subscribe((state, prev) => {
  if (state.phase !== prev.phase) applyPhase(state.phase);
});

// Touching the feed while Facebook is still building it can make the feed fail
// No timeout: while Facebook shows its error screen there is nothing to clean or ask about
const SETTLE_FAST_POLL_MS = 100;
const SETTLE_SLOW_POLL_MS = 1000;
const SETTLE_FAST_PHASE_MS = 15000;
let isPageSettled = false;

async function orchestrateTasks() {
  if (!isPageSettled) return;
  try {
    const isNewsfeedPage = isFbNewsfeedPage();
    const [isFriendFocus, cleanMode] = await Promise.all([
      storage.get(storage.key.isFriendFocus),
      getCleanMode(),
    ]);
    const phase: FeedPhase =
      isNewsfeedPage && isFriendFocus ? resolveFeedPhase(cleanMode) : 'idle';

    logger.debug(
      `orchestrate: newsfeedPage=${isNewsfeedPage}, friendFocus=${isFriendFocus}, cleanMode=${cleanMode}, phase=${phase}, visible=${!document.hidden}, newsfeedObserver=${!!newsfeedObserver}, storiesObserver=${!!storiesObserver}`
    );

    feedSession.setState({ phase, cleanMode });

    if (document.hidden) {
      stopTasks();
    } else if (phase === 'clean') {
      await ensureTasks();
    }
  } catch (error) {
    logger.error('Error orchestrating tasks:', error);
  }
}

const onSettingChange = () => {
  resetVisitChoiceForSettingChange();
  orchestrateTasks();
};

storage.onChange(storage.key.isFriendFocus, onSettingChange);
storage.onChange(storage.key.cleanMode, onSettingChange);

document.addEventListener('visibilitychange', orchestrateTasks);

preloadFeedData().catch((error) =>
  logger.error('Error preloading feed data:', error)
);

const hasFirstPost = () =>
  !!document.querySelector('div[role="main"] div[data-ad-rendering-role="profile_name"]');

const waitForFirstPost = () => {
  const startedAt = Date.now();
  const poll = () => {
    reloadIfFeedCrashed();
    if (isFbNewsfeedPage() && !hasFirstPost()) {
      const isFastPhase = Date.now() - startedAt < SETTLE_FAST_PHASE_MS;
      setTimeout(poll, isFastPhase ? SETTLE_FAST_POLL_MS : SETTLE_SLOW_POLL_MS);
      return;
    }

    logger.debug(`page settled: firstPost=${hasFirstPost()}`);
    isPageSettled = true;
    orchestrateTasks();
  };
  poll();
};

waitForFirstPost();

// Listen for URL changes
// This is used to listen for URL changes by user action on browser and notify the content script
(function () {
  const notifyUrlChange = () => {
    logger.debug('URL changed');
    orchestrateTasks();
  };

  // Hook pushState
  const pushState = history.pushState;
  history.pushState = function (...args) {
    pushState.apply(history, args);
    notifyUrlChange();
  };

  // Hook replaceState
  const replaceState = history.replaceState;
  history.replaceState = function (...args) {
    replaceState.apply(history, args);
    notifyUrlChange();
  };

  // Back / forward buttons
  window.addEventListener('popstate', notifyUrlChange);
})();

// Load page hook script
// This is used to listen for URL changes by Facebook script and notify the content script
const script = document.createElement('script');
script.src = chrome.runtime.getURL('src/content_scripts/newsfeed/page_hook.js');
script.type = 'text/javascript';
script.onload = () => script.remove();

(document.head || document.documentElement).appendChild(script);

// Listen for FB changed event
window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  if (event.data?.type === FB_CHANGED_EVENT) {
    logger.debug(`FB_CHANGED_EVENT received: trigger=${event.data.trigger}`);
    orchestrateTasks();
  }
});

// periodic check every 3 seconds
setInterval(async () => {
  logger.debug(`periodic check`);
  await orchestrateTasks();
  reloadIfFeedCrashed();
  if (feedSession.getState().phase === 'clean') retryFeedErrorIfShown();
}, 3000);
