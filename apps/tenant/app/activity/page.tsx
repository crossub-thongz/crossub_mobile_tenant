'use client';

import { Bell, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useAuth } from '@/components/providers/auth-provider';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { ROUTES, SIGNED_IN_MENU, repairDetail, rentReviewDetail } from '@/constants/routes';
import { formatDate } from '@/lib/utils';
import { isActiveMaintenanceRequest } from '@/lib/maintenance-request-filters';
import { belongsToLease } from '@/lib/tenant-selection';

type ActivityFilter = 'All' | 'Open' | 'Completed';
type CaseKind = 'Action required' | 'In progress' | 'Completed';

const FILTERS: { id: ActivityFilter; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Open', label: 'Open' },
  { id: 'Completed', label: 'Completed' },
];

type ActivityItem = {
  key: string;
  name: string;
  detail: string;
  kind: CaseKind;
  type: string;
  href: string;
};

function closedInspection(status: string): boolean {
  const value = status.toLowerCase();
  return value.includes('complete') || value.includes('cancel') || value.includes('publish');
}

export default function ActivityPage() {
  const { logout } = useAuth();
  const { lease, inspections, maintenance, rentReviews, vacatingCase, onboardingSteps, leasingOnboarding, loading, notifications } = useTenantData();
  const [filter, setFilter] = useState<ActivityFilter>('All');
  const [menuOpen, setMenuOpen] = useState(false);
  const unreadNotices = notifications.filter((item) => !item.read).length;
  const items: ActivityItem[] = [];

  for (const inspection of inspections.filter((item) => belongsToLease(item, lease))) {
    const closed = closedInspection(inspection.status);
    items.push({
      key: `inspection-${inspection.id}`,
      name: inspection.type === 'routine' ? 'Routine inspection' : inspection.type === 'ingoing' ? 'Ingoing inspection' : inspection.type === 'open' ? 'Open inspection' : 'Outgoing inspection',
      detail: [inspection.status, inspection.scheduledAt ? formatDate(inspection.scheduledAt) : ''].filter(Boolean).join(' · '),
      kind: closed ? 'Completed' : 'In progress',
      type: 'Inspection',
      href: inspection.href,
    });
  }

  const keyStep = leasingOnboarding && belongsToLease(leasingOnboarding, lease)
    ? onboardingSteps.find((step) => step.id === 'key_pickup')
    : undefined;
  if (keyStep && keyStep.status !== 'completed') {
    items.push({
      key: 'keys',
      name: 'Key collection',
      detail: 'Confirm key collected',
      kind: 'In progress',
      type: 'Key collection',
      href: keyStep.href || ROUTES.ONBOARDING,
    });
  }

  for (const repair of maintenance.filter((item) => belongsToLease(item, lease))) {
    const closed = !isActiveMaintenanceRequest(repair);
    const needsAction = repair.completionApprovalPending || repair.scheduleApprovalPending || repair.responsibilityAckRequired;
    items.push({
      key: `repair-${repair.id}`,
      name: repair.description || repair.category,
      detail: repair.statusLabel,
      kind: needsAction ? 'Action required' : closed ? 'Completed' : 'In progress',
      type: 'Maintenance',
      href: repairDetail(repair.id),
    });
  }

  for (const review of rentReviews.filter((item) => belongsToLease(item, lease))) {
    items.push({
      key: `review-${review.id}`,
      name: 'Rent review',
      detail: review.propertyAddress,
      kind: review.status === 'pending' ? 'Action required' : 'Completed',
      type: 'Leasing',
      href: rentReviewDetail(review.id),
    });
  }

  if (vacatingCase && vacatingCase.status !== 'cancelled') {
    const settled = vacatingCase.status === 'completed';
    items.push({
      key: `vacating-${vacatingCase.id}`,
      name: 'Notice to vacate',
      detail: [vacatingCase.propertyAddress, vacatingCase.vacatingDate ? `Vacate ${formatDate(vacatingCase.vacatingDate)}` : ''].filter(Boolean).join(' · '),
      kind: settled ? 'Completed' : 'In progress',
      type: 'Vacating',
      href: ROUTES.VACATING,
    });
  }

  const visible = items.filter((item) => filter === 'All' || (filter === 'Completed' ? item.kind === 'Completed' : item.kind !== 'Completed'));

  return (
    <TenantShell>
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h1 className="min-w-0 flex-1 text-2xl font-bold">Activity</h1>
          <Link href={ROUTES.NOTIFICATIONS} aria-label="Notifications" className="relative flex size-9 items-center justify-center rounded-full border border-border">
            <Bell className="size-[18px]" />
            {unreadNotices ? <span className="bg-destructive absolute top-1.5 right-2 size-2 rounded-full" /> : null}
          </Link>
          <button type="button" aria-label="Menu" onClick={() => setMenuOpen(true)} className="flex size-9 items-center justify-center rounded-full">
            <Menu className="size-5" />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={
                filter === item.id
                  ? 'rounded-full border border-primary bg-primary px-3 py-2 text-xs font-semibold text-white'
                  : 'rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold text-[#78857b]'
              }
            >
              {item.label}
            </button>
          ))}
        </div>
        <section className="overflow-hidden rounded-[18px] bg-card">
          <Link href={ROUTES.PROPERTY} className="block border-b border-border px-4 py-4">
            <p className="text-muted-foreground text-xs">{loading ? 'Loading your tenancy…' : lease?.propertyAddress || 'No property linked'}</p>
            <p className="mt-1.5 text-xs font-bold text-primary">Change property</p>
          </Link>
          {loading ? (
            <p className="text-muted-foreground px-4 py-6 text-center text-sm">Loading your tenancy…</p>
          ) : visible.length === 0 ? (
            <p className="text-muted-foreground px-4 py-6 text-center text-sm">
              {filter === 'Open' ? 'Nothing open for this tenancy.' : `Nothing in ${filter.toLowerCase()} for this tenancy.`}
            </p>
          ) : (
            visible.map((item) => (
              <Link key={item.key} href={item.href} className="block border-b border-border px-4 py-4 last:border-b-0">
                <p className="text-[15px] font-bold">{item.name}</p>
                <p className="text-muted-foreground mt-1 text-xs">{item.detail}</p>
                <span className="mt-2 inline-block rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-primary">{item.type}</span>
              </Link>
            ))
          )}
        </section>
      </div>
      {menuOpen ? (
        <div className="fixed inset-0 z-[60]">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/30" onClick={() => setMenuOpen(false)} />
          <div className="absolute top-0 right-0 flex h-full w-[min(100%,20rem)] flex-col bg-card">
            <div className="flex items-center justify-between px-4 py-3">
              <p className="text-muted-foreground text-xs font-medium uppercase">Menu</p>
              <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {SIGNED_IN_MENU.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm">
                  {item.label}
                </Link>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              className="text-destructive px-4 py-4 text-left text-sm font-semibold"
            >
              Sign out
            </button>
          </div>
        </div>
      ) : null}
    </TenantShell>
  );
}
