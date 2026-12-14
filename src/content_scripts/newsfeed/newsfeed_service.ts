import storage from '@/common/storage';
import {
  findFeedPosts,
  findStoriesElements,
  isFriendPost,
  isFollowingPost,
  isGroupPost,
  isMemoryPost,
  isRealPost,
  isReelsUnit,
  getPostKey,
} from './newsfeed_utils';
import { sendMessage } from '@/common/background_contract/client';
import { logger } from '@/common/logger';

type HiddenResult = { keys: string[]; unkeyedCount: number };

const emptyResult = (): HiddenResult => ({ keys: [], unkeyedCount: 0 });

const recordHidden = (result: HiddenResult, key: string | undefined) => {
  if (key) result.keys.push(key);
  else result.unkeyedCount++;
};

const NOT_ALLOWED_STORY = 'friendfocus-not-allowed-story';
const NOT_ALLOWED_POST = 'friendfocus-not-allowed-post';
const CLEAN_FLAG = 'data-friendfocus-clean';
const HIDE_STYLE_ID = 'friendfocus-hide-style';

// Marked items stay in the DOM; this one rule hides them only while the root flag is set
const HIDE_CSS = `
html[${CLEAN_FLAG}] [${NOT_ALLOWED_POST}] > :first-child { display: none !important; }
html[${CLEAN_FLAG}] [${NOT_ALLOWED_STORY}] { width: 0px !important; }
`;

const ensureHideStyle = () => {
  if (document.getElementById(HIDE_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = HIDE_STYLE_ID;
  style.textContent = HIDE_CSS;
  (document.head || document.documentElement).appendChild(style);
};

export const setFeedCleaned = (isCleaned: boolean) => {
  if (isCleaned) ensureHideStyle();
  document.documentElement.toggleAttribute(CLEAN_FLAG, isCleaned);
};

export const countHiddenItems = () =>
  document.querySelectorAll(`[${NOT_ALLOWED_POST}], [${NOT_ALLOWED_STORY}]`)
    .length;

const markIfNew = (element: Element, marker: string): boolean => {
  if (element.hasAttribute(marker)) return false;
  element.setAttribute(marker, 'true');
  return true;
};

const hideStories = (
  allowedNameSet: Set<string>,
  followingNameSet: Set<string>,
  isFollowingsEnabled: boolean
): HiddenResult => {
  const result = emptyResult();
  const storiesElements = findStoriesElements();
  if (!storiesElements?.length) return result;

  const isAllowedStory = (story: Element) => {
    if (story.querySelector('a[href="/stories/create/"]')) return true;
    const spans = story.querySelectorAll('span');
    const spanTexts = Array.from(spans).map((span) => span.textContent?.trim());
    return spanTexts.some((text) => {
      if (!text) return false;
      return (
        allowedNameSet.has(text) ||
        (isFollowingsEnabled && followingNameSet.has(text))
      );
    });
  };

  const notAllowedStories = Array.from(storiesElements).filter(
    (story) => !isAllowedStory(story)
  );

  notAllowedStories.forEach((story) => {
    const ownerName = Array.from(story.querySelectorAll('span'))
      .map((span) => span.textContent?.trim())
      .find(Boolean);
    if (markIfNew(story, NOT_ALLOWED_STORY)) {
      recordHidden(result, ownerName ? `story:${ownerName}` : undefined);
    }
  });

  return result;
};

// Profile data type for consolidated loading
type ProfileData = {
  slugSet: Set<string>;
  nameSet: Set<string>;
};

// Cache for profile data
const profileDataCache: { [key: string]: ProfileData } = {};

// Generic profile data loader
const getProfileData = async (
  storageKey:
    | typeof storage.key.friendList
    | typeof storage.key.followingList
    | typeof storage.key.groupList
): Promise<ProfileData> => {
  if (profileDataCache[storageKey]) {
    return profileDataCache[storageKey];
  }

  const list = await storage.get(storageKey);
  const data: ProfileData = {
    slugSet: new Set(list?.map((p) => p.slug) || []),
    nameSet: new Set(list?.map((p) => p.name) || []),
  };

  profileDataCache[storageKey] = data;
  return data;
};

storage.onChange(storage.key.friendListUpdatedAt, () => {
  delete profileDataCache[storage.key.friendList];
});

storage.onChange(storage.key.followingListUpdatedAt, () => {
  delete profileDataCache[storage.key.followingList];
});

storage.onChange(storage.key.groupListUpdatedAt, () => {
  delete profileDataCache[storage.key.groupList];
});

export const preloadFeedData = async () => {
  const [isFollowingsEnabled, isGroupsEnabled] = await Promise.all([
    storage.get(storage.key.isFollowingsEnabled),
    storage.get(storage.key.isGroupsEnabled),
  ]);
  await Promise.all([
    getProfileData(storage.key.friendList),
    isFollowingsEnabled && getProfileData(storage.key.followingList),
    isGroupsEnabled && getProfileData(storage.key.groupList),
  ]);
};

const hideNewsfeedPosts = (
  feedPosts: Element[],
  friendSlugSet: Set<string>,
  isFollowingsEnabled: boolean,
  followingSlugSet: Set<string>,
  isGroupsEnabled: boolean,
  groupSlugSet: Set<string>,
  groupNameSet: Set<string>
): HiddenResult => {
  const isAllowedPost = (post: Element) =>
    isMemoryPost(post) ||
    isFriendPost(post, friendSlugSet) ||
    (isFollowingsEnabled && isFollowingPost(post, followingSlugSet)) ||
    (isGroupsEnabled && isGroupPost(post, groupSlugSet, groupNameSet));

  const notAllowedPosts = feedPosts.filter(
    (post) =>
      isReelsUnit(post) || (isRealPost(post) && !isAllowedPost(post))
  );

  const result = emptyResult();

  notAllowedPosts.forEach((post) => {
    const key = getPostKey(post);
    if (markIfNew(post, NOT_ALLOWED_POST)) recordHidden(result, key);
  });

  return result;
};

export const updateFriendFocus = async () => {
  const isFollowingsEnabled = !!(await storage.get(
    storage.key.isFollowingsEnabled
  ));
  const isGroupsEnabled = !!(await storage.get(storage.key.isGroupsEnabled));

  const resolveEmpties = () =>
    Promise.resolve({ slugSet: new Set<string>(), nameSet: new Set<string>() });

  // Load profile data once per type (single storage call)
  const [friendProfileData, followingProfileData, groupProfileData] =
    await Promise.all([
      getProfileData(storage.key.friendList),
      isFollowingsEnabled
        ? getProfileData(storage.key.followingList)
        : resolveEmpties(),
      isGroupsEnabled
        ? getProfileData(storage.key.groupList)
        : resolveEmpties(),
    ]);

  const hiddenStories = hideStories(
    friendProfileData.nameSet,
    followingProfileData.nameSet,
    isFollowingsEnabled
  );

  const feedPosts = findFeedPosts();
  const hiddenPosts = hideNewsfeedPosts(
    feedPosts || [],
    friendProfileData.slugSet,
    isFollowingsEnabled,
    followingProfileData.slugSet,
    isGroupsEnabled,
    groupProfileData.slugSet,
    groupProfileData.nameSet
  );

  const postKeys = [...hiddenStories.keys, ...hiddenPosts.keys];
  const unkeyedCount = hiddenStories.unkeyedCount + hiddenPosts.unkeyedCount;

  if (postKeys.length > 0 || unkeyedCount > 0) {
    sendMessage('INCREMENT_TODAY_BLOCKED_POSTS_COUNT', {
      postKeys,
      unkeyedCount,
    });
  }
  logger.debug('newly hidden:', { postKeys, unkeyedCount });
};
