const KEY = 'csb_selected_tenancy';

const CURRENT = new Set(['ACTIVE', 'SIGNED', 'PARTIALLY_SIGNED', 'SENT']);

export function isCurrentTenancy(status: string): boolean {
  return CURRENT.has(status);
}

export function readSelectedTenancyId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(KEY);
}

export function writeSelectedTenancyId(id: string): void {
  window.localStorage.setItem(KEY, id);
}

function streetLine(value: string | null | undefined): string {
  return (value ?? '').split(',')[0].trim().toLowerCase();
}

/** True when a record belongs to the tenancy currently shown. A missing property is not a match. */
export function belongsToLease(
  item: { propertyId?: string | null; propertyAddress?: string | null },
  lease: { propertyId?: string; propertyAddress: string } | null,
): boolean {
  if (!lease) return false;
  if (item.propertyId && lease.propertyId) return item.propertyId === lease.propertyId;
  const left = streetLine(item.propertyAddress);
  const right = streetLine(lease.propertyAddress);
  return Boolean(left) && Boolean(right) && left === right;
}

/** Trust ledger, contract-only payments, or not yet confirmed by the tenancy. */
export type RentPaymentsMode = 'trust' | 'contract' | 'unknown';

/**
 * The agency uses CROSSUB accounting only when the tenancy says so.
 * A missing value is unknown: the page waits rather than assuming a ledger.
 */
export function rentPaymentsMode(accounting: string | null | undefined): RentPaymentsMode {
  if (accounting === 'crossub_trust' || accounting === 'self_managed') return 'trust';
  if (accounting === 'agent_trust') return 'contract';
  return 'unknown';
}

/** Who accounts for rent. The agency sets this. Unknown is not a ledger. */
export function showsRentLedger(accounting: string | null | undefined): boolean {
  return rentPaymentsMode(accounting) === 'trust';
}

export function tenancyAccounting(tenancy: object): string | null {
  const value = (tenancy as { accounting?: unknown }).accounting;
  return typeof value === 'string' ? value : null;
}
