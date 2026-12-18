'use client';

import { Bell, ChevronRight, ClipboardList, Home, KeyRound, LogOut, Search, SlidersHorizontal, Wrench } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { PropertySwitchBar } from '@/components/tenant/property-switch-bar';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { ROUTES, repairDetail, rentReviewDetail } from '@/constants/routes';
import { formatDate } from '@/lib/utils';
import { isActiveMaintenanceRequest } from '@/lib/maintenance-request-filters';
import { belongsToLease } from '@/lib/tenant-selection';

type ActivityFilter = 'All' | 'Active' | 'Upcoming' | 'Completed';
type CaseKind = 'Action required' | 'In progress' | 'Completed';
type ActivityPhase = 'active' | 'upcoming' | 'completed';

const FILTERS: { id: ActivityFilter; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Active', label: 'Active' },
  { id: 'Upcoming', label: 'Upcoming' },
  { id: 'Completed', label: 'Completed' },
];

type ActivityItem = {
  key: string;
  name: string;
  detail: string;
  kind: CaseKind;
  phase: ActivityPhase;
  type: 'Maintenance' | 'Inspections' | 'Rent review' | 'Key collection' | 'Vacating';
  href: string;
};

function isFuture(value: string | null | undefined): boolean {
  if (!value) return false;
  const time = new Date(value).getTime();
  return Number.isFinite(time) && time > Date.now();
}

function requestedFilter(value: string | null): ActivityFilter {
  if (value === 'All' || value === 'Active' || value === 'Upcoming' || value === 'Completed') return value;
  if (value === 'Open') return 'Active';
  return 'Active';
}

function closedInspection(status: string): boolean {
  const value = status.toLowerCase();
  return value.includes('complete') || value.includes('cancel') || value.includes('publish');
}

export default function ActivityPage() {
  const { lease, inspections, maintenance, rentReviews, vacatingCase, onboardingSteps, leasingOnboarding, loading, notifications } = useTenantData();
  const [filter, setFilter] = useState<ActivityFilter>('Active');
  const [picked, setPicked] = useState<ActivityItem['type'][] | null>(null);
  const [query, setQuery] = useState('');
  const [topicsOpen, setTopicsOpen] = useState(false);
  const unreadNotices = notifications.some((item) => !item.read);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setFilter(requestedFilter(params.get('filter')));
    const requestedCategory = params.get('category');
    if (requestedCategory === 'Inspections' || requestedCategory === 'Maintenance' || requestedCategory === 'Rent review' || requestedCategory === 'Key collection' || requestedCategory === 'Vacating') {
      setPicked([requestedCategory]);
    }
  }, []);
  const items: ActivityItem[] = [];

  for (const inspection of inspections.filter((item) => belongsToLease(item, lease))) {
    const closed = closedInspection(inspection.status);
    const upcoming = !closed && isFuture(inspection.scheduledAt);
    items.push({
      key: `inspection-${inspection.id}`,
      name: inspection.type === 'routine' ? 'Routine inspection' : inspection.type === 'ingoing' ? 'Ingoing inspection' : inspection.type === 'open' ? 'Open inspection' : 'Outgoing inspection',
      detail: [inspection.status, inspection.scheduledAt ? formatDate(inspection.scheduledAt) : ''].filter(Boolean).join(' · '),
      kind: closed ? 'Completed' : 'In progress',
      phase: closed ? 'completed' : upcoming ? 'upcoming' : 'active',
      type: 'Inspections',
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
      phase: 'active',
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
      phase: closed ? 'completed' : 'active',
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
      phase: review.status === 'pending' ? 'active' : 'completed',
      type: 'Rent review',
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
      phase: settled ? 'completed' : 'active',
      type: 'Vacating',
      href: ROUTES.VACATING,
    });
  }

  const categoryOrder: ActivityItem['type'][] = ['Maintenance', 'Inspections', 'Rent review', 'Key collection', 'Vacating'];
  const present = categoryOrder.filter((topic) => items.some((item) => item.type === topic));
  const chosen = (picked ?? present).filter((topic) => present.includes(topic));
  const needle = query.trim().toLowerCase();
  const visible = items.filter((item) => {
    if (!chosen.includes(item.type)) return false;
    if (needle && !`${item.name} ${item.detail} ${item.type}`.toLowerCase().includes(needle)) return false;
    if (filter === 'All') return true;
    return item.phase === filter.toLowerCase();
  });

  return (
    <TenantShell>
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h1 className="min-w-0 flex-1 text-[27px] leading-tight font-bold text-[#073F5D]">Activity</h1>
          <Link href={ROUTES.NOTIFICATIONS} aria-label="Notifications" className="relative flex size-10 items-center justify-center">
            <Bell className="size-6 text-[#073F5D]" />
            {unreadNotices ? <span className="absolute top-1.5 right-1.5 size-[7px] rounded-full bg-[#00ad81] ring-2 ring-white" /> : null}
          </Link>
        </div>
        {lease ? <PropertySwitchBar /> : <p className="text-muted-foreground text-sm">No property linked</p>}
        <label className="flex items-center gap-2.5 rounded-[14px] border border-[#deebe6] bg-white px-3 text-[#56766f]">
          <Search className="size-4 shrink-0" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search activity"
            className="h-11 w-full bg-transparent text-sm text-[#073F5D] outline-none"
          />
        </label>
        <div className="grid grid-cols-[repeat(4,minmax(0,1fr))_38px] items-center gap-[5px]">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={
                filter === item.id
                  ? 'h-[38px] rounded-full border border-[#007b60] bg-[#007b60] text-xs font-semibold text-white'
                  : 'h-[38px] rounded-full border border-[#dceae4] bg-white text-xs font-semibold text-[#526d70]'
              }
            >
              {item.label}
            </button>
          ))}
          <button type="button" aria-label="Filter by topic" onClick={() => setTopicsOpen((open) => !open)} className="flex h-[38px] items-center justify-center rounded-full border border-[#dceae4] bg-white text-[#073F5D]">
            <SlidersHorizontal className="size-4" />
          </button>
        </div>
        {topicsOpen ? (
          <div className="overflow-hidden rounded-2xl border border-[#dfebe7] bg-white">
            {present.map((topic) => {
              const on = chosen.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => {
                    setPicked((current) => {
                      const base = current ?? present;
                      return base.includes(topic) ? base.filter((item) => item !== topic) : [...base, topic];
                    });
                  }}
                  className="block w-full border-t border-[#e6eeeb] px-4 py-3 text-left text-sm first:border-t-0"
                >
                  {on ? '☑ ' : '☐ '}
                  {topic}
                </button>
              );
            })}
            {present.length === 0 ? <p className="text-muted-foreground px-4 py-3 text-sm">No categories on this tenancy.</p> : null}
          </div>
        ) : null}
        <section className="overflow-hidden rounded-[20px] border border-[#dfebe7] bg-white px-4">
          {loading ? (
            <p className="text-muted-foreground px-1 py-6 text-center text-sm">Loading your tenancy…</p>
          ) : visible.length === 0 ? (
            <p className="text-muted-foreground px-1 py-6 text-center text-sm">
              {chosen.length === 0 ? 'Choose a category in the filter.' : `Nothing in ${filter.toLowerCase()} for this tenancy.`}
            </p>
          ) : (
            visible.map((item) => {
              const status = item.phase === 'completed' ? 'Completed' : item.phase === 'upcoming' ? 'Scheduled' : item.kind;
              const Icon = item.type === 'Inspections' ? ClipboardList : item.type === 'Key collection' ? KeyRound : item.type === 'Vacating' ? LogOut : item.type === 'Rent review' ? Home : Wrench;
              const tagClass =
                status === 'Completed'
                  ? 'bg-[#e7f6ee] text-[#077758]'
                  : status === 'Scheduled'
                    ? 'bg-[#eeeaff] text-[#5b519e]'
                    : status === 'In progress'
                      ? 'bg-[#e8f3ff] text-[#235e94]'
                      : 'bg-[#fff3d9] text-[#936412]';
              return (
                <Link key={item.key} href={item.href} className="flex items-center gap-3 border-t border-[#e6eeeb] py-3.5 first:border-t-0">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e7f6ef] text-[#077758]">
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-[#073F5D]">{item.name}</span>
                    <span className="mt-0.5 block text-xs text-[#5d756f]">{item.detail}</span>
                    <span className={`mt-1.5 inline-flex h-[22px] items-center rounded-[10px] px-2 text-[11px] leading-[22px] font-semibold ${tagClass}`}>{status}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-[#849b99]" />
                </Link>
              );
            })
          )}
        </section>
      </div>
    </TenantShell>
  );
}
