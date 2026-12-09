/**
 * Tenant date/time display. Same rules as the tenant phone app:
 * dates are always DD/MM/YYYY, times are h:mm am/pm, and neither follows
 * the browser language. A date-only or UTC-midnight value uses the digits
 * in the string. Other datetimes use the local calendar.
 */

function toValidDate(input: Date | string): Date | null {
  const d = typeof input === 'string' ? new Date(input) : input;
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return null;
  return d;
}

function fallbackDateLabel(input: Date | string): string {
  if (typeof input === 'string' && input.trim()) return input.trim();
  return '—';
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function fromParts(day: number, month: number, year: number): string {
  return `${pad(day)}/${pad(month)}/${year}`;
}

/** Calendar date. Example: "09/06/2026". */
export function formatDateMedium(input: Date | string): string {
  if (typeof input === 'string') {
    const written = /^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.\d+)?Z)?$/.exec(input.trim());
    if (written) return `${written[3]}/${written[2]}/${written[1]}`;
  }
  const d = toValidDate(input);
  if (!d) return fallbackDateLabel(input);
  return fromParts(d.getDate(), d.getMonth() + 1, d.getFullYear());
}

export const formatDate = formatDateMedium;

/** Time only. Example: "3:30 pm". */
export function formatTimeShort(input: Date | string): string {
  const d = toValidDate(input);
  if (!d) return fallbackDateLabel(input);
  const hours = d.getHours();
  const minutes = pad(d.getMinutes());
  const suffix = hours >= 12 ? 'pm' : 'am';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${suffix}`;
}

export const formatTime = formatTimeShort;

/** Date with time. Example: "09/06/2026, 3:30 pm". */
export function formatDateTimeMedium(input: Date | string): string {
  const d = toValidDate(input);
  if (!d) return fallbackDateLabel(input);
  return `${formatDateMedium(d)}, ${formatTimeShort(d)}`;
}

export const formatDateTime = formatDateTimeMedium;

export function dayKey(input: Date | string): string {
  const d = toValidDate(input);
  if (!d) return typeof input === 'string' ? input.slice(0, 10) || 'unknown' : 'unknown';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
