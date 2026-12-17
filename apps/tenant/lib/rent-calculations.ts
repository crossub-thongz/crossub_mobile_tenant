export type RentPaymentCycle = 'weekly' | 'fortnightly' | 'monthly';

export function normalizePaymentCycle(raw?: string | null): RentPaymentCycle {
  const value = raw?.trim().toLowerCase();
  if (value === 'fortnightly' || value === 'monthly') return value;
  return 'weekly';
}

/** Convert stored weekly rent into the tenant's payment-cycle amount. */
export function amountFromWeeklyRent(
  weekly: number,
  cycle: RentPaymentCycle,
): number {
  if (!weekly || weekly <= 0) return 0;
  if (cycle === 'weekly') return Math.round(weekly * 100) / 100;
  if (cycle === 'fortnightly') return Math.round(weekly * 2 * 100) / 100;
  return Math.round(((weekly * 52) / 12) * 100) / 100;
}

export function paymentCycleUnitLabel(cycle: RentPaymentCycle): string {
  switch (cycle) {
    case 'fortnightly':
      return 'fortnight';
    case 'monthly':
      return 'month';
    default:
      return 'week';
  }
}

export function paymentCycleTitle(cycle: RentPaymentCycle): string {
  switch (cycle) {
    case 'fortnightly':
      return 'Fortnightly';
    case 'monthly':
      return 'Monthly';
    default:
      return 'Weekly';
  }
}

export function resolveLeaseRentCycle(lease: {
  paymentCycle?: string | null;
  leaseTerm?: string;
} | null): RentPaymentCycle {
  if (lease?.paymentCycle) return normalizePaymentCycle(lease.paymentCycle);
  const term = lease?.leaseTerm?.toLowerCase() ?? '';
  if (term.includes('fortnight')) return 'fortnightly';
  if (term.includes('month')) return 'monthly';
  return 'weekly';
}

export function resolveCycleRentAmount(lease: {
  rentWeekly: number;
  paymentCycle?: string | null;
  leaseTerm?: string;
} | null): number | null {
  if (!lease || lease.rentWeekly <= 0) return null;
  const cycle = resolveLeaseRentCycle(lease);
  return amountFromWeeklyRent(lease.rentWeekly, cycle);
}

export type TrustRentPeriod = { start: Date; end: Date; amount: number };

export type TrustRentSchedule = {
  badge: 'Up to date' | 'Overdue' | 'Paid ahead' | null;
  tone: 'ok' | 'late';
  paidTo: Date;
  headline: 'Next rent payment' | 'Overdue rent';
  dueLabel: 'Due date' | 'Was due';
  due: Date;
  amount: number;
  period: TrustRentPeriod;
  extra: TrustRentPeriod[];
};

function dayFrom(value: string): Date | null {
  const written = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (written) return new Date(Number(written[1]), Number(written[2]) - 1, Number(written[3]));
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

function shiftDays(value: Date, days: number): Date {
  const next = new Date(value);
  next.setDate(next.getDate() + days);
  return next;
}

/** Paid-to plus the contract cycle. Overdue is one finished period. Later periods stay separate. */
export function trustRentSchedule(input: {
  weekly: number;
  cycle: RentPaymentCycle;
  paidTo: string;
  today?: Date;
}): TrustRentSchedule | null {
  if (!input.paidTo || input.weekly <= 0) return null;
  const paidTo = dayFrom(input.paidTo);
  if (!paidTo) return null;
  const today = input.today ? new Date(input.today) : new Date();
  today.setHours(0, 0, 0, 0);
  const span = input.cycle === 'monthly' ? 30 : input.cycle === 'fortnightly' ? 14 : 7;
  const amount = amountFromWeeklyRent(input.weekly, input.cycle);
  const overdue: TrustRentPeriod[] = [];
  let open: TrustRentPeriod | null = null;
  let cursor = paidTo;
  for (let index = 0; index < 36; index += 1) {
    const start = shiftDays(cursor, 1);
    const end = shiftDays(cursor, span);
    if (start.getTime() > today.getTime()) break;
    const period = { start, end, amount };
    if (end.getTime() < today.getTime()) overdue.push(period);
    else {
      open = period;
      break;
    }
    cursor = end;
  }
  if (overdue.length > 0) {
    const first = overdue[0];
    return {
      badge: 'Overdue',
      tone: 'late',
      paidTo,
      headline: 'Overdue rent',
      dueLabel: 'Was due',
      due: first.end,
      amount: first.amount,
      period: first,
      extra: [...overdue.slice(1), ...(open ? [open] : [])],
    };
  }
  if (open) {
    return {
      badge: null,
      tone: 'ok',
      paidTo,
      headline: 'Next rent payment',
      dueLabel: 'Due date',
      due: open.end,
      amount: open.amount,
      period: open,
      extra: [],
    };
  }
  const start = shiftDays(paidTo, 1);
  const end = shiftDays(paidTo, span);
  const ahead = paidTo.getTime() > shiftDays(today, 7).getTime();
  return {
    badge: ahead ? 'Paid ahead' : 'Up to date',
    tone: 'ok',
    paidTo,
    headline: 'Next rent payment',
    dueLabel: 'Due date',
    due: end,
    amount,
    period: { start, end, amount },
    extra: [],
  };
}
