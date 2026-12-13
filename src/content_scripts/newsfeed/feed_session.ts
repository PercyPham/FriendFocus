import { createStore } from 'zustand/vanilla';
import type { CleanMode } from '@/common/types';

export type FeedPhase = 'idle' | 'asking' | 'clean' | 'show-all';
export type VisitChoice = 'clean' | 'show-all';

type FeedSessionState = {
  phase: FeedPhase;
  cleanMode: CleanMode;
  hiddenCount: number;
};

export const feedSession = createStore<FeedSessionState>(() => ({
  phase: 'idle',
  cleanMode: 'auto',
  hiddenCount: 0,
}));

// Per-tab: survives a reload, gone in a new tab or visit
const VISIT_CHOICE_KEY = 'friendfocus:visit';

const loadVisitChoice = (): VisitChoice | undefined => {
  try {
    const value = sessionStorage.getItem(VISIT_CHOICE_KEY);
    return value === 'clean' || value === 'show-all' ? value : undefined;
  } catch {
    return undefined;
  }
};

let visitChoice = loadVisitChoice();

const persistVisitChoice = (choice: VisitChoice | undefined) => {
  visitChoice = choice;
  try {
    if (choice) sessionStorage.setItem(VISIT_CHOICE_KEY, choice);
    else sessionStorage.removeItem(VISIT_CHOICE_KEY);
  } catch {
    // Storage blocked: the in-memory choice still holds until the page unloads
  }
};

export const clearVisitChoice = () => persistVisitChoice(undefined);

let keepVisitOnNextSettingChange = false;

// Keeps this page as it is when a setting changes from here; the new setting applies from the next visit
export const pinVisitChoice = () => {
  const { phase } = feedSession.getState();
  if (phase === 'clean' || phase === 'show-all') persistVisitChoice(phase);
  keepVisitOnNextSettingChange = true;
};

export const resetVisitChoiceForSettingChange = () => {
  if (keepVisitOnNextSettingChange) {
    keepVisitOnNextSettingChange = false;
    return;
  }
  clearVisitChoice();
};

export const resolveFeedPhase = (cleanMode: CleanMode): FeedPhase => {
  if (visitChoice) return visitChoice;
  return cleanMode === 'auto' ? 'clean' : 'asking';
};

export const chooseForVisit = (choice: VisitChoice) => {
  persistVisitChoice(choice);
  feedSession.setState({ phase: choice });
};
