import type { FriendInfo, FollowingInfo, GroupInfo, ExportData, CleanMode } from '@/common/types';

export type MessageContract = {
  SET_FRIEND_FOCUS: {
    req: boolean;
    res: void;
  };

  SET_CLEAN_MODE: {
    req: CleanMode;
    res: void;
  };

  START_COLLECTING_FRIEND_LIST: {
    req: void;
    res: void;
  };

  SAVE_FRIEND_LIST: {
    req: FriendInfo[];
    res: void;
  };

  CLOSE_TAB: {
    req: void;
    res: void;
  };

  INCREMENT_TODAY_BLOCKED_POSTS_COUNT: {
    req: { postKeys: string[]; unkeyedCount: number };
    res: void;
  };

  SET_FOLLOWINGS_ENABLED: {
    req: boolean;
    res: void;
  };

  START_COLLECTING_FOLLOWING_LIST: {
    req: { enableWhenDone?: boolean } | undefined;
    res: void;
  };

  SAVE_FOLLOWING_LIST: {
    req: FollowingInfo[];
    res: void;
  };

  SET_GROUPS_ENABLED: {
    req: boolean;
    res: void;
  };

  START_COLLECTING_GROUP_LIST: {
    req: { enableWhenDone?: boolean } | undefined;
    res: void;
  };

  SAVE_GROUP_LIST: {
    req: GroupInfo[];
    res: void;
  };

  OPEN_EXTENSION_POPUP: {
    req: void;
    res: void;
  };

  SET_STATUS_INDICATOR_VISIBLE: {
    req: boolean;
    res: void;
  };

  IMPORT_DATA: {
    req: ExportData;
    res: void;
  };

  ANSWER_ANNOUNCEMENT_CARD: {
    req: { switchToAsk: boolean };
    res: void;
  };

  MARK_ANNOUNCEMENT_SEEN: {
    req: { badge?: true; tag?: true };
    res: void;
  };

  MARK_FEED_SWITCH_TIP_SEEN: {
    req: void;
    res: void;
  };
};

export type MessageType = keyof MessageContract;

export const MESSAGE_TYPES = [
  'SET_FRIEND_FOCUS',
  'SET_CLEAN_MODE',
  'START_COLLECTING_FRIEND_LIST',
  'SAVE_FRIEND_LIST',
  'CLOSE_TAB',
  'INCREMENT_TODAY_BLOCKED_POSTS_COUNT',
  'SET_FOLLOWINGS_ENABLED',
  'START_COLLECTING_FOLLOWING_LIST',
  'SAVE_FOLLOWING_LIST',
  'SET_GROUPS_ENABLED',
  'START_COLLECTING_GROUP_LIST',
  'SAVE_GROUP_LIST',
  'OPEN_EXTENSION_POPUP',
  'SET_STATUS_INDICATOR_VISIBLE',
  'IMPORT_DATA',
  'ANSWER_ANNOUNCEMENT_CARD',
  'MARK_ANNOUNCEMENT_SEEN',
  'MARK_FEED_SWITCH_TIP_SEEN',
] as const satisfies MessageType[];

void (0 as any as (typeof MESSAGE_TYPES)[number] satisfies keyof MessageContract);
void (0 as any as MessageType satisfies (typeof MESSAGE_TYPES)[number]);
