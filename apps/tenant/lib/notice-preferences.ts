export const NOTICE_TYPE = {
  RENT_DUE: 'RENT_DUE',
  RENT_RECEIVED: 'RENT_RECEIVED',
  MAINTENANCE: 'MAINTENANCE',
  INSPECTION: 'INSPECTION',
  RENT_REVIEW: 'RENT_REVIEW',
  MESSAGE: 'MESSAGE',
  LEASE: 'LEASE',
} as const;

export type NoticeTypeId = (typeof NOTICE_TYPE)[keyof typeof NOTICE_TYPE];

const KEY = 'csb_notice_prefs';

export const NOTICE_ROWS: { id: NoticeTypeId; title: string; hint: string }[] = [
  { id: 'RENT_DUE', title: 'Rent due', hint: 'Showing on this phone' },
  { id: 'RENT_RECEIVED', title: 'Rent received', hint: 'Showing on this phone' },
  { id: 'MAINTENANCE', title: 'Maintenance progress', hint: 'Bookings and repair status updates' },
  { id: 'INSPECTION', title: 'Inspection reminders', hint: 'Upcoming routine and entry visits' },
  { id: 'RENT_REVIEW', title: 'Rent review', hint: 'Showing on this phone' },
  { id: 'MESSAGE', title: 'New messages', hint: 'Replies from your property manager or contractor' },
  { id: 'LEASE', title: 'Lease', hint: 'Showing on this phone' },
];

function emptyPrefs(): Record<NoticeTypeId, boolean> {
  return {
    RENT_DUE: true,
    RENT_RECEIVED: true,
    MAINTENANCE: true,
    INSPECTION: true,
    RENT_REVIEW: true,
    MESSAGE: true,
    LEASE: true,
  };
}

export function loadNoticePrefs(): Record<NoticeTypeId, boolean> {
  const prefs = emptyPrefs();
  const raw = window.localStorage.getItem(KEY);
  if (!raw) return prefs;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    for (const id of Object.keys(prefs) as NoticeTypeId[]) {
      if (typeof parsed[id] === 'boolean') prefs[id] = parsed[id];
    }
  } catch {
    return emptyPrefs();
  }
  return prefs;
}

export function saveNoticePref(id: NoticeTypeId, enabled: boolean): Record<NoticeTypeId, boolean> {
  const prefs = loadNoticePrefs();
  prefs[id] = enabled;
  window.localStorage.setItem(KEY, JSON.stringify(prefs));
  return prefs;
}
