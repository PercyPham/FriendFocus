- Top ancestor: `div[role="main"]`
- Create Post & Stories: both have `div[role="region"]`
  - Stories: has `div[role="row"]`
- Newsfeed Ancestor: Sibling of Create Post & Stories
- Posts' Parent: Sibling of an `<h3>`, and have multiple div as direct children

- Post body:

  - Profile header: `div[data-ad-rendering-role="profile_name"]`
  - Text: `div[data-ad-rendering-role="story_message"]`
  - Like button: `div[data-ad-rendering-role="like_button"]`

- Only feed items with both `profile_name` and `like_button` count as posts and can be hidden; anything else
  (Facebook's "Something went wrong" card, memory/story cards, loading placeholders) is always left visible.
- Exception: the Reels carousel (a non-post item containing `a[href*="/reel/"]`, `isReelsUnit`) is always hidden in clean mode.
- `feed_error_retry.ts` auto-clicks the "Try again" button on that error card (label match, 2s apart, max 5 in a row;
  the count resets once the card is gone). The full-feed "Reload page" screen is not auto-clicked.

- On This Day post (Memory post)
  - "See more Memories": `a[href^="/onthisday"]`

## Hiding and cleaning modes

- On a full page load, nothing touches the feed until the first post header appears (first `profile_name`
  in `div[role="main"]`, checked by `waitForFirstPost` in `index.ts`: every 100ms, then every 1s after 15s). No timeout fallback: while
  Facebook shows its error screen and no posts, no Friend Focus UI shows. It doesn't wait for the
  feed container or like button: those render seconds later and delayed the Ask prompt. Friend/following/group lists are read during the wait (`preloadFeedData`).
- Facebook itself sometimes fails the feed, even with the extension disabled. `reloadIfFeedCrashed` clicks the
  full-feed "Reload page" button when Friend Focus is on, at most once per tab every 3 minutes (sessionStorage).
- Hidden items are only **marked** (`friendfocus-not-allowed-post` / `friendfocus-not-allowed-story`); nothing is removed or styled inline.
  One injected `<style id="friendfocus-hide-style">` hides marked items while `<html data-friendfocus-clean>` is set.
  Show-all removes that flag; cleaning again sets it, so marked posts reappear/hide instantly and are never counted twice.
- Phases (`feed_session.ts`): `idle` (off or not on the feed) · `asking` (Ask mode, no choice yet: prompt card, feed untouched) · `clean` · `show-all`.
- The per-tab choice lives in `sessionStorage["friendfocus:visit"]` (`clean` | `show-all`): kept on reload and SPA navigation, gone in a new tab.
  Changing `is_friend_focus` or `clean_mode` clears it, except right after `pinVisitChoice()` (the announcement card's
  "Ask me each visit" keeps the current page as it is).
- What's-new announcement (`src/common/announcement.ts`): the `announcement` record is written on extension update only
  (`src/background/announcement.ts`). The card shows to Always users ~3s after the feed loads, stacked above the switch.
  `feed_switch_tip_seen` gates the one-time tip above the switch after the first Ask choice.
