import { sendMessage } from '@/common/background_contract/client';
import storage, { KeyType, ValueTypeMap } from '@/common/storage';
import { getTodayDateString } from '@/common/utils';
import type { CleanMode } from '@/common/types';
import { isAnnouncementActive } from '@/common/announcement';
import { create } from 'zustand';

interface PopupState {
  init: () => Promise<void>;
  initializing: boolean;

  friendCount: number;
  friendListUpdatedAt: number | null;
  buildFriendList: () => Promise<void>;

  isFriendFocus: boolean;
  toggleFriendFocus: () => Promise<void>;
  setFriendFocus: (isFriendFocus: boolean) => Promise<void>;

  cleanMode: CleanMode;
  setCleanMode: (cleanMode: CleanMode) => Promise<void>;

  // Snapshot taken when the popup opens, so the tag stays for this open only
  showWhatsNew: boolean;

  isFollowingsEnabled: boolean;
  toggleFollowings: () => Promise<void>;
  followingCount: number;
  buildFollowingsList: (options?: {
    enableWhenDone?: boolean;
  }) => Promise<void>;
  followingListUpdatedAt: number | null;

  isGroupsEnabled: boolean;
  toggleGroups: () => Promise<void>;
  groupCount: number;
  groupListUpdatedAt: number | null;
  buildGroupList: (options?: { enableWhenDone?: boolean }) => Promise<void>;

  isStatusIndicatorVisible: boolean;
  toggleStatusIndicatorVisibility: () => Promise<void>;

  blockedToday: number;
}

export const usePopupStore = create<PopupState>((set, get) => {
  const sync = async <
    KState extends keyof PopupState,
    KStorage extends KeyType
  >(
    stateKey: KState,
    storageKey: KStorage,
    transform?: (
      value: ValueTypeMap[KStorage] | undefined
    ) => PopupState[KState]
  ) => {
    storage.onChange(storageKey, (val) =>
      set({ [stateKey]: transform?.(val) ?? val })
    );
    const val = await storage.get(storageKey);
    set({ [stateKey]: transform?.(val) ?? val });
  };

  return {
    init: async () => {
      set({ initializing: true });

      await Promise.all([
        sync('isFriendFocus', storage.key.isFriendFocus),
        sync('cleanMode', storage.key.cleanMode, (val) => val ?? 'auto'),
        sync('friendCount', storage.key.friendCount),
        sync('friendListUpdatedAt', storage.key.friendListUpdatedAt),
        sync('isFollowingsEnabled', storage.key.isFollowingsEnabled),
        sync('followingCount', storage.key.followingCount),
        sync('followingListUpdatedAt', storage.key.followingListUpdatedAt),
        sync('isGroupsEnabled', storage.key.isGroupsEnabled),
        sync('groupCount', storage.key.groupCount),
        sync('groupListUpdatedAt', storage.key.groupListUpdatedAt),
        sync(
          'isStatusIndicatorVisible',
          storage.key.isStatusIndicatorVisible,
          (val) => val ?? true
        ),
        sync('blockedToday', storage.key.blockedPostsLog, (val) => {
          const today = getTodayDateString();
          return val?.[today] || 0;
        }),
      ]);

      const announcement = await storage.get(storage.key.announcement);
      // Only ever turns on: a second init (StrictMode) may read the record after it was marked seen
      if (isAnnouncementActive(announcement) && !announcement.tagSeen) {
        set({ showWhatsNew: true });
      }
      sendMessage('MARK_ANNOUNCEMENT_SEEN', { badge: true, tag: true });

      set({ initializing: false });
    },
    initializing: false,

    friendCount: 0,
    friendListUpdatedAt: null,

    isFriendFocus: false,
    toggleFriendFocus: () =>
      sendMessage('SET_FRIEND_FOCUS', !get().isFriendFocus),
    setFriendFocus: (isFriendFocus: boolean) =>
      sendMessage('SET_FRIEND_FOCUS', isFriendFocus),

    showWhatsNew: false,

    cleanMode: 'auto',
    setCleanMode: (cleanMode: CleanMode) =>
      sendMessage('SET_CLEAN_MODE', cleanMode),

    buildFriendList: () => sendMessage('START_COLLECTING_FRIEND_LIST'),

    followingCount: 0,
    isFollowingsEnabled: false,
    toggleFollowings: () =>
      sendMessage('SET_FOLLOWINGS_ENABLED', !get().isFollowingsEnabled),
    buildFollowingsList: (options: { enableWhenDone?: boolean } = {}) =>
      sendMessage('START_COLLECTING_FOLLOWING_LIST', options),
    followingListUpdatedAt: null,

    isGroupsEnabled: false,
    toggleGroups: () =>
      sendMessage('SET_GROUPS_ENABLED', !get().isGroupsEnabled),
    groupCount: 0,
    groupListUpdatedAt: null,
    buildGroupList: (options: { enableWhenDone?: boolean } = {}) =>
      sendMessage('START_COLLECTING_GROUP_LIST', options),

    isStatusIndicatorVisible: true,
    toggleStatusIndicatorVisibility: () =>
      sendMessage(
        'SET_STATUS_INDICATOR_VISIBLE',
        !get().isStatusIndicatorVisible
      ),
    blockedToday: 0,
  };
});
