// One "what's new" announcement at a time; bump the version to start a fresh one on the next update
export const ANNOUNCEMENT_VERSION = '1.8.0';

export type Announcement = {
  version: string;
  cardSeen: boolean;
  badgeSeen: boolean;
  tagSeen: boolean;
};

export const isAnnouncementActive = (
  record: Announcement | undefined
): record is Announcement => record?.version === ANNOUNCEMENT_VERSION;
