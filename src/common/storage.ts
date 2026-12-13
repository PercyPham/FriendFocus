import type { CleanMode, FriendInfo, FollowingInfo, GroupInfo } from './types';
import type { Announcement } from './announcement';

// Storage keys
export const Key = {
  isFriendFocus: 'is_friend_focus',
  cleanMode: 'clean_mode',

  friendList: 'friend_list',
  friendCount: 'friend_count',
  friendListUpdatedAt: 'friend_list_updated_at',

  blockedPostsLog: 'blocked_posts_log',
  countedPostKeys: 'counted_post_keys',

  isFollowingsEnabled: 'is_followings_enabled',
  followingList: 'following_list',
  followingCount: 'following_count',
  followingListUpdatedAt: 'following_list_updated_at',

  isGroupsEnabled: 'is_groups_enabled',
  groupList: 'group_list',
  groupCount: 'group_count',
  groupListUpdatedAt: 'group_list_updated_at',

  isStatusIndicatorVisible: 'is_status_indicator_visible',

  announcement: 'announcement',
  feedSwitchTipSeen: 'feed_switch_tip_seen',
} as const;

export type KeyType = (typeof Key)[keyof typeof Key];
export type ValueType = ValueTypeMap[KeyType];

export type BlockedPostsLog = Record<string, number>; // { "2025-12-15": 42 }
export type CountedPostKeys = { date: string; keys: string[] };

export type ValueTypeMap = {
  [Key.isFriendFocus]: boolean;
  [Key.cleanMode]: CleanMode;
  [Key.friendList]: FriendInfo[];
  [Key.friendCount]: number;
  [Key.friendListUpdatedAt]: number | null;
  [Key.blockedPostsLog]: BlockedPostsLog;
  [Key.countedPostKeys]: CountedPostKeys;
  [Key.isFollowingsEnabled]: boolean;
  [Key.isGroupsEnabled]: boolean;
  [Key.followingList]: FollowingInfo[];
  [Key.followingCount]: number;
  [Key.followingListUpdatedAt]: number | null;
  [Key.groupList]: GroupInfo[];
  [Key.groupCount]: number;
  [Key.groupListUpdatedAt]: number | null;
  [Key.isStatusIndicatorVisible]: boolean;
  [Key.announcement]: Announcement;
  [Key.feedSwitchTipSeen]: boolean;
};

void (0 as any as ValueTypeMap satisfies Record<KeyType, unknown>);

type Handler<K extends KeyType> = (value: ValueTypeMap[K] | undefined) => void;
const handlers: Partial<Record<KeyType, Set<Handler<any>>>> = {};

chrome.storage.local.onChanged.addListener((changes) => {
  Object.entries(changes).forEach(([key, change]) => {
    handlers[key as KeyType]?.forEach((handler) =>
      handler(change.newValue as ValueTypeMap[KeyType] | undefined)
    );
  });
});

// Read-only storage access (safe for popup and content scripts)
export const storage = {
  key: Key,
  get: async <K extends KeyType>(
    key: K
  ): Promise<ValueTypeMap[K] | undefined> => {
    const val = await chrome.storage.local.get(key);
    return val[key] as ValueTypeMap[K] | undefined;
  },
  onChange: <K extends KeyType>(
    key: K,
    callback: (value: ValueTypeMap[K] | undefined) => void
  ): (() => void) => {
    const keyHandlers = (handlers[key] ??= new Set());
    keyHandlers.add(callback);
    return () => keyHandlers.delete(callback);
  },
};

// Unset only for 1.7.x data the migration missed: those users had the automatic behaviour
export const getCleanMode = async (): Promise<CleanMode> =>
  (await storage.get(Key.cleanMode)) ?? 'auto';

export default storage;
