import storage from '@/common/storage';
import {
  ANNOUNCEMENT_VERSION,
  Announcement,
  isAnnouncementActive,
} from '@/common/announcement';
import { storageWriter } from './storage-writer';
import { logger } from '@/common/logger';

const BADGE_COLOR = '#1d64d8';
const BADGE_TEXT_COLOR = '#ffffff';

const parseVersion = (version: string) =>
  version.split('.').map((part) => Number.parseInt(part, 10) || 0);

export const isVersionBefore = (version: string, target: string) => {
  const a = parseVersion(version);
  const b = parseVersion(target);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff < 0;
  }
  return false;
};

export async function applyBadge() {
  const record = await storage.get(storage.key.announcement);
  const showBadge = isAnnouncementActive(record) && !record.badgeSeen;
  await chrome.action.setBadgeText({ text: showBadge ? 'NEW' : '' });
  if (!showBadge) return;
  await chrome.action.setBadgeBackgroundColor({ color: BADGE_COLOR });
  await chrome.action.setBadgeTextColor({ color: BADGE_TEXT_COLOR });
}

/** Runs on `reason === 'update'` only, after the storage migration. */
export async function startAnnouncement(previousVersion: string | undefined) {
  if (!previousVersion || !isVersionBefore(previousVersion, ANNOUNCEMENT_VERSION)) return;

  const [record, friendListUpdatedAt, cleanMode] = await Promise.all([
    storage.get(storage.key.announcement),
    storage.get(storage.key.friendListUpdatedAt),
    storage.get(storage.key.cleanMode),
  ]);
  if (isAnnouncementActive(record)) return;
  // Not onboarded yet: onboarding gives them Ask mode, like a new install
  if (!friendListUpdatedAt) return;

  const alreadyOnAsk = cleanMode === 'ask';
  await storageWriter.set(storage.key.announcement, {
    version: ANNOUNCEMENT_VERSION,
    cardSeen: alreadyOnAsk,
    badgeSeen: alreadyOnAsk,
    tagSeen: alreadyOnAsk,
  });
  logger.info('Started announcement', { version: ANNOUNCEMENT_VERSION, alreadyOnAsk });
  await applyBadge();
}

export async function markAnnouncementSeen(
  seen: Partial<Pick<Announcement, 'cardSeen' | 'badgeSeen' | 'tagSeen'>>
) {
  const record = await storage.get(storage.key.announcement);
  if (!isAnnouncementActive(record)) return;
  await storageWriter.set(storage.key.announcement, { ...record, ...seen });
  await applyBadge();
}
