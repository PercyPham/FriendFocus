import { logger } from '@/common/logger';

export const findStoriesElements = () => {
  const mainDiv = document.querySelector('div[role="main"]');
  if (!mainDiv) return undefined;

  const regionDivs = mainDiv.querySelectorAll('div[role="region"]');
  const storiesAncestor = Array.from(regionDivs).find((region) =>
    region.querySelector('div[role="row"]')
  );
  if (!storiesAncestor) return undefined;

  const storiesElements = storiesAncestor.querySelectorAll(
    'div[data-type="hscroll-child"]'
  );
  if (!storiesElements.length) return undefined;

  return storiesElements;
};

export const findStoriesParent = () => {
  const storiesElements = findStoriesElements();
  return storiesElements?.[0]?.parentElement ?? undefined;
};

let foundFeedsParent: Element | undefined = undefined;

export const findFeedsParent = () => {
  if (foundFeedsParent && document.body.contains(foundFeedsParent)) {
    return foundFeedsParent;
  }

  let feedsParent = findFeedsParent1stWay();
  if (!feedsParent) {
    feedsParent = findFeedsParent2ndWay();
  }

  foundFeedsParent = feedsParent;
  return feedsParent;
};

function findFeedsParent1stWay() {
  const mainDiv = document.querySelector('div[role="main"]');
  if (!mainDiv) return undefined;

  const h3s = mainDiv.querySelectorAll('h3');
  const feedPostsHeader = Array.from(h3s).find((h3) =>
    h3.textContent?.toLowerCase().includes('feed')
  );
  if (!feedPostsHeader) return undefined;

  const feedPostsWrapper = feedPostsHeader.parentElement;
  if (!feedPostsWrapper) return undefined;

  const feedPostsChildren = feedPostsWrapper.children;

  const feedsParent = Array.from(feedPostsChildren).find((div) => {
    if (div.children.length < 2) return false;

    const hasAllDivsInside = Array.from(div.children).every(
      (nestedChild) => nestedChild.tagName === 'DIV'
    );
    return hasAllDivsInside;
  });

  return feedsParent;
}

function findFeedsParent2ndWay() {
  const body = document.body;

  const likeButtons = body.querySelectorAll(
    'div[data-ad-rendering-role="like_button"]'
  );
  if (likeButtons.length < 2) return undefined;

  const [like1, like2] = likeButtons;

  return findNearestCommonParent(body, like1, like2);
}

function findNearestCommonParent(
  furthestAncestor: Element,
  el1: Element,
  el2: Element
) {
  const el1Ancestors = new Set<Element>();
  let current: Element | null = el1;

  while (current && current !== furthestAncestor) {
    el1Ancestors.add(current);
    current = current.parentElement;
  }

  if (current === furthestAncestor) el1Ancestors.add(furthestAncestor);

  current = el2;
  while (current) {
    if (el1Ancestors.has(current)) return current;
    if (current === furthestAncestor) break;
    current = current.parentElement;
  }

  return undefined;
}

export const findFeedPosts = () => {
  const feedsParent = findFeedsParent();
  if (!feedsParent) return undefined;

  const feedPosts = Array.from(feedsParent.children);
  return feedPosts;
};

const findProfileName = (post: Element) =>
  post.querySelector('div[data-ad-rendering-role="profile_name"]');

const findLikeButton = (post: Element) =>
  post.querySelector('div[data-ad-rendering-role="like_button"]');

export const isRealPost = (post: Element) =>
  !!findProfileName(post) && !!findLikeButton(post);

export const isReelsUnit = (post: Element) =>
  !isRealPost(post) && !!post.querySelector('a[href*="/reel/"]');

const findAllHeaderAElements = (
  post: Element
): [boolean, HTMLAnchorElement[]] => {
  const profileNameDiv = findProfileName(post);
  if (!profileNameDiv) return [false, []];

  const likeButton = findLikeButton(post);
  if (!likeButton) return [false, []];

  let commonParent: Element | null = null;
  let headerDiv: Element | null = null;
  let actionDiv: Element | null = null;

  let headerEle = profileNameDiv;
  const headerEleSet = new Set<Element>();
  const headerChildMap: Map<Element, Element> = new Map();
  while (headerEle.parentElement !== post) {
    headerChildMap.set(headerEle.parentElement!, headerEle);
    headerEleSet.add(headerEle.parentElement!);
    headerEle = headerEle.parentElement!;
  }

  let actionEle = likeButton;
  const actionPath: Element[] = [];
  while (actionEle !== post) {
    actionPath.push(actionEle);
    if (headerEleSet.has(actionEle.parentElement!)) {
      commonParent = actionEle.parentElement!;
      headerDiv = headerChildMap.get(commonParent)!;
      actionDiv = actionEle;
      break;
    }
    actionEle = actionEle.parentElement!;
  }

  if (!commonParent || !headerDiv || !actionDiv) return [false, []];

  const aElements = headerDiv.querySelectorAll('a');
  return [true, Array.from(aElements)];
};

export const isFriendPost = (post: Element, friendSlugsSet: Set<string>) => {
  const [isSuccess, aElements] = findAllHeaderAElements(post);
  if (!isSuccess) return false;

  const foundFriendSlugElement = aElements.find((a) => {
    const href = a.getAttribute('href');
    if (!href || !href.startsWith('https://www.facebook.com')) return false;
    const url = new URL(href);
    const pathname = url.pathname;
    if (pathname.split('/').length !== 2) return false;

    // Extract slug - for profile.php URLs, include only the 'id' query parameter
    let slug = pathname.split('/')[1];
    if (slug === 'profile.php') {
      const id = url.searchParams.get('id');
      if (id) {
        slug = `profile.php?id=${id}`;
      }
    }

    const isFriendSlug = friendSlugsSet.has(slug);
    return isFriendSlug;
  });

  return !!foundFriendSlugElement;
};

export const isFollowingPost = (
  post: Element,
  followingSlugsSet: Set<string>
) => {
  const [isSuccess, aElements] = findAllHeaderAElements(post);
  if (!isSuccess) return false;

  const foundFollowingSlugElement = aElements.find((a) => {
    const href = a.getAttribute('href');
    if (!href || !href.startsWith('https://www.facebook.com')) return false;
    const url = new URL(href);
    const pathname = url.pathname;
    if (pathname.split('/').length !== 2) return false;

    // Extract slug - for profile.php URLs, include only the 'id' query parameter
    let slug = pathname.split('/')[1];
    if (slug === 'profile.php') {
      const id = url.searchParams.get('id');
      if (id) {
        slug = `profile.php?id=${id}`;
      }
    }

    const isFollowingSlug = followingSlugsSet.has(slug);
    return isFollowingSlug;
  });

  return !!foundFollowingSlugElement;
};

export const isGroupPost = (
  post: Element,
  groupSlugSet: Set<string>,
  groupNameSet: Set<string>
) => {
  const [isSuccess, aElements] = findAllHeaderAElements(post);
  if (!isSuccess) return false;

  const foundGroupElement = aElements.find((a) => {
    const href = a.getAttribute('href');
    if (!href) return false;

    const name = a.textContent?.trim() || '';

    // Check if this is a group link
    const parts = href.split('/');
    if (parts.length < 2) return false;

    // Handle both full URLs (https://www.facebook.com/groups/123) and relative URLs (/groups/123)
    let groupsIndex = parts.findIndex((part) => part === 'groups');
    if (groupsIndex === -1) return false;

    // Extract group ID from URL (e.g., /groups/123456789/)
    const groupId = parts[groupsIndex + 1];
    if (!groupId) return false;

    // Create slug in the same format as stored (groups/123456789)
    const slug = `groups/${groupId}`;

    return groupSlugSet.has(slug) || groupNameSet.has(name);
  });

  return !!foundGroupElement;
};

export const isMemoryPost = (post: Element) => {
  const a = post.querySelector('a[href^="/onthisday"]');
  return !!a;
};

const POST_LINK_PATTERN =
  /\/(posts|videos|reel|permalink\.php|photo|photo\.php|watch)\b|story_fbid=|[?&]fbid=/;
const POST_KEY_PARAMS = ['story_fbid', 'id', 'fbid', 'v'];

export const getPostKey = (post: Element): string | undefined => {
  const reelHref = post
    .querySelector('a[href*="/reel/"]')
    ?.getAttribute('href');
  if (reelHref) {
    try {
      return `reel:${new URL(reelHref, window.location.origin).pathname}`;
    } catch {
      // fall through to generic post link detection
    }
  }

  const anchors = post.querySelectorAll('a[href]');
  for (const a of Array.from(anchors)) {
    const href = a.getAttribute('href');
    if (!href || !POST_LINK_PATTERN.test(href)) continue;

    try {
      const url = new URL(href, window.location.origin);
      const params = POST_KEY_PARAMS.filter((name) =>
        url.searchParams.has(name)
      ).map((name) => `${name}=${url.searchParams.get(name)}`);
      return [url.pathname, ...params].join('?');
    } catch {
      continue;
    }
  }
  return undefined;
};

export async function waitTillExists(
  targetName: string,
  elementFinder: () => Element | undefined,
  timeout = 5000,
  interval = 100
) {
  const startTime = Date.now();
  let element = elementFinder();
  while (!element) {
    if (Date.now() - startTime > timeout) {
      logger.debug(`Timeout waiting for ${targetName} element`);
      return undefined;
    }
    await new Promise((resolve) => setTimeout(resolve, interval));
    element = elementFinder();
  }
  return element;
}
