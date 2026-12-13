import storage from '@/common/storage';
import { storageWriter } from './storage-writer';
import { logger } from '@/common/logger';

/**
 * 1.7.x → 1.8: introduces `clean_mode`. Idempotent: does nothing once `clean_mode` is set.
 * Users who never finished onboarding are left untouched so onboarding gives them On + Ask.
 */
export async function migrateStorage() {
  const [cleanMode, friendListUpdatedAt, isFriendFocus] = await Promise.all([
    storage.get(storage.key.cleanMode),
    storage.get(storage.key.friendListUpdatedAt),
    storage.get(storage.key.isFriendFocus),
  ]);

  if (cleanMode !== undefined) return;
  if (!friendListUpdatedAt) return;

  await storageWriter.set(storage.key.isFriendFocus, isFriendFocus === true);
  await storageWriter.set(storage.key.cleanMode, 'auto');
  logger.info('Migrated storage to clean_mode=auto', { isFriendFocus });
}
