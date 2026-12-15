'use client';

import {
  Bell,
  Building2,
  ClipboardList,
  KeyRound,
  Menu,
  Phone,
  Wrench,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useAuth } from '@/components/providers/auth-provider';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { ROUTES, SIGNED_IN_MENU, repairDetail, rentReviewDetail, routineInspection } from '@/constants/routes';
import { hrefWithFrom } from '@/lib/back-navigation';
import { findPendingRentReview } from '@/lib/rent-review';
import { isActiveMaintenanceRequest } from '@/lib/maintenance-request-filters';
import { findUrgentRoutineInspection, needsRoutineInspectionAction } from '@/lib/routine-inspection';
import {
  amountFromWeeklyRent,
  paymentCycleTitle,
  resolveLeaseRentCycle,
} from '@/lib/rent-calculations';
import { belongsToLease } from '@/lib/tenant-selection';
import { displayName, formatCurrency, formatDate } from '@/lib/utils';

const MENU = SIGNED_IN_MENU;

const MOVE_IN = ['deposit', 'bond', 'lease_signing', 'key_pickup'] as const;

function statusTone(status: string): 'progress' | 'done' | 'attention' {
  const value = status.toLowerCase();
  if (value.includes('complete') || value.includes('approved')) return 'done';
  if (value.includes('action') || value.includes('required')) return 'attention';
  return 'progress';
}

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const data = useTenantData();
  const [menuOpen, setMenuOpen] = useState(false);
  const {
    lease,
    loading,
    apiConnected,
    profileUnlinked,
    maintenance,
    inspections,
    routineInspections,
    rentReviews,
    onboardingSteps,
    vacatingCase,
    arrears,
    notifications,
    tenancies,
    leasingOnboarding,
  } = data;
  const canSwitchProperty = tenancies.filter((item) => ['ACTIVE', 'SIGNED', 'PARTIALLY_SIGNED', 'SENT'].includes(item.status)).length > 1;

  const propertyRepairs = maintenance.filter((item) => belongsToLease(item, lease));
  const propertyInspections = inspections.filter((item) => belongsToLease(item, lease));
  const propertyRoutines = routineInspections.filter((item) => belongsToLease(item, lease));
  const propertyReviews = rentReviews.filter((item) => belongsToLease(item, lease));
  const openRepairs = propertyRepairs.filter(isActiveMaintenanceRequest);
  const needsCompletion = openRepairs.find((item) => item.completionApprovalPending);
  const pendingReview = findPendingRentReview(propertyReviews);
  const urgentRoutine = findUrgentRoutineInspection(propertyRoutines);
  const routineNeedsAction = urgentRoutine ? needsRoutineInspectionAction(urgentRoutine) : false;
  const onboardingForLease = Boolean(
    leasingOnboarding && belongsToLease(leasingOnboarding, lease),
  );
  const onboardingOpen = onboardingForLease && onboardingSteps.some(
    (step) => MOVE_IN.includes(step.id as (typeof MOVE_IN)[number]) && step.status !== 'completed',
  );
  const keyStep = onboardingForLease
    ? onboardingSteps.find((step) => step.id === 'key_pickup' && step.status !== 'completed')
    : undefined;
  const unreadNotices = notifications.some((item) => !item.read);
  const cycle = lease ? resolveLeaseRentCycle(lease) : 'weekly';
  const rentAmount = lease && lease.rentWeekly > 0 ? amountFromWeeklyRent(lease.rentWeekly, cycle) : 0;
  const name = user ? displayName(user) : '';

  const actions = [
    { icon: Wrench, title: 'Report issue', subtitle: 'Submit maintenance request', href: '/repairs/new' },
    { icon: Phone, title: 'Contact us', subtitle: 'Contact us tell us your request', href: `${ROUTES.MESSAGES_NEW}?subject=${encodeURIComponent('Contact us')}` },
    { icon: ClipboardList, title: 'Inspections', subtitle: 'Manage your inspections', href: ROUTES.INSPECTIONS },
    ...(keyStep
      ? [{ icon: KeyRound, title: 'Key handover', subtitle: 'Submit key handover', href: keyStep.href || ROUTES.ONBOARDING }]
      : []),
  ];

  const slides: { id: string; title: string; meta: string; value: string; action?: string; href?: string }[] = [];
  if (arrears && arrears.stage !== 'resolved') {
    slides.push({
      id: 'arrears',
      title: 'Rent past the paid-to date',
      meta: `Due on ${formatDate(arrears.dueDate)}`,
      value: formatCurrency(arrears.outstandingAmount),
      ...(data.showsLedger ? { action: 'Pay now', href: ROUTES.ACCOUNTING } : {}),
    });
  }
  if (vacatingCase && vacatingCase.status === 'open') {
    slides.push({
      id: 'vacating',
      title: 'End of lease',
      meta: 'Vacate',
      value: vacatingCase.vacatingDate ? formatDate(vacatingCase.vacatingDate) : 'Date on the notice',
      action: 'Renew now',
      href: ROUTES.TERMINATION,
    });
  }
  if ((!arrears || arrears.stage === 'resolved') && rentAmount > 0) {
    slides.push({
      id: 'rent',
      title: 'Next rent payment',
      meta: paymentCycleTitle(cycle),
      value: formatCurrency(rentAmount),
      ...(data.showsLedger ? { action: 'Pay now', href: ROUTES.ACCOUNTING } : {}),
    });
  }
  if (routineNeedsAction && urgentRoutine) {
    slides.push({
      id: 'routine',
      title: 'Routine inspection',
      meta: '',
      value: urgentRoutine.flow === 'self' ? 'Begin your self-inspection' : urgentRoutine.scheduledAt ? formatDate(urgentRoutine.scheduledAt) : 'Open the visit',
      action: 'Open',
      href: routineInspection(urgentRoutine.id),
    });
  }
  if (onboardingOpen) {
    slides.push({
      id: 'onboarding',
      title: 'Move-in checklist',
      meta: '',
      value: 'Deposit, bond, lease, and keys',
      action: 'Open',
      href: ROUTES.ONBOARDING,
    });
  }
  if (pendingReview) {
    slides.push({
      id: 'review',
      title: 'Rent review',
      meta: '',
      value: `Proposed ${formatCurrency(pendingReview.proposedRentWeekly)} / week`,
      action: 'Open',
      href: rentReviewDetail(pendingReview.id),
    });
  }
  if (needsCompletion) {
    slides.push({
      id: 'repair-done',
      title: 'Repair finished',
      meta: '',
      value: 'Confirm the work is complete',
      action: 'Open',
      href: repairDetail(needsCompletion.id),
    });
  }

  const featuredInspection = propertyInspections.find((item) => {
    const status = item.status.toLowerCase();
    return !status.includes('complete') && !status.includes('cancel') && !status.includes('publish');
  });
  const progress = [
    ...openRepairs.slice(0, 2).map((item) => ({
      id: item.id,
      title: item.description || item.category,
      subtitle: item.urgency === 'urgent' ? `Urgent · ${item.statusLabel}` : item.statusLabel,
      href: repairDetail(item.id),
    })),
    ...(featuredInspection
      ? [{
          id: featuredInspection.id,
          title: featuredInspection.type === 'routine' ? 'Routine inspection' : featuredInspection.type === 'ingoing' ? 'Ingoing inspection' : featuredInspection.type === 'open' ? 'Open inspection' : 'Outgoing inspection',
          subtitle: [featuredInspection.status, featuredInspection.scheduledAt ? formatDate(featuredInspection.scheduledAt) : ''].filter(Boolean).join(' · '),
          href: featuredInspection.href,
        }]
      : []),
  ];

  return (
    <TenantShell>
      <div className="space-y-3">
        <section className="space-y-3 rounded-3xl bg-card p-3.5">
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-full bg-[#12324a] text-white">
              <span className="text-sm font-semibold">{name ? name.slice(0, 1) : 'T'}</span>
            </span>
            <p className="min-w-0 flex-1 truncate text-lg font-bold text-primary">{name ? `Hi ${name}` : 'Hi'}</p>
            <Link href={ROUTES.NOTIFICATIONS} aria-label="Notifications" className="relative flex size-9 items-center justify-center rounded-full border border-border">
              <Bell className="size-[18px]" />
              {unreadNotices ? <span className="bg-destructive absolute top-1.5 right-2 size-2 rounded-full" /> : null}
            </Link>
            <button type="button" aria-label="Menu" onClick={() => setMenuOpen(true)} className="flex size-9 items-center justify-center rounded-full">
              <Menu className="size-5" />
            </button>
          </div>
          {loading ? (
            <p className="text-muted-foreground text-sm">Loading your tenancy…</p>
          ) : canSwitchProperty || !lease ? (
            <Link href={canSwitchProperty ? ROUTES.PROPERTY : ROUTES.PROPERTIES} className="flex items-center gap-2.5 rounded-2xl bg-secondary p-3">
              <Building2 className="size-4 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="text-muted-foreground block text-[11px]">{canSwitchProperty ? 'Switch property' : 'Current address'}</span>
                <span className="block truncate text-sm font-bold">{lease ? lease.propertyAddress : 'No property linked'}</span>
              </span>
              {canSwitchProperty ? <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-white">Change</span> : null}
            </Link>
          ) : (
            <div className="flex items-center gap-2.5 rounded-2xl bg-secondary p-3">
              <Building2 className="size-4 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="text-muted-foreground block text-[11px]">Current address</span>
                <span className="block truncate text-sm font-bold">{lease.propertyAddress}</span>
              </span>
            </div>
          )}
        </section>

        <h2 className="pt-1 text-lg font-bold">Quick Actions</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {actions.map((action) => (
            <Link key={action.title} href={action.href} className="flex min-h-[132px] flex-col gap-2 rounded-[22px] bg-card p-4">
              <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-primary">
                <action.icon className="size-[18px]" />
              </span>
              <span className="text-[15px] font-bold">{action.title}</span>
              <span className="text-muted-foreground text-xs leading-4">{action.subtitle}</span>
            </Link>
          ))}
        </div>

        {!loading && slides.length > 0 ? (
          <>
            <h2 className="pt-1 text-lg font-bold">Needs Your Attention</h2>
            <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
              {slides.map((slide) => {
                const body = (
                  <>
                    <span className="text-base font-bold">{slide.title}</span>
                    <span className="flex items-end gap-2">
                      <span className="min-w-0 flex-1">
                        {slide.meta ? <span className="block text-xs text-[#ffe4e4]">{slide.meta}</span> : null}
                        <span className="block text-[22px] leading-tight font-extrabold">{slide.value}</span>
                      </span>
                      {slide.action ? <span className="rounded-2xl bg-white px-2.5 py-1.5 text-xs font-bold text-primary">{slide.action}</span> : null}
                    </span>
                  </>
                );
                const className = 'flex w-[280px] shrink-0 flex-col gap-3 rounded-[22px] bg-destructive p-4 text-white';
                return slide.href ? (
                  <Link key={slide.id} href={slide.href} className={className}>
                    {body}
                  </Link>
                ) : (
                  <div key={slide.id} className={className}>
                    {body}
                  </div>
                );
              })}
            </div>
          </>
        ) : null}

        {loading ? <p className="text-muted-foreground text-xs">Loading your tenancy…</p> : null}
        {!loading && !apiConnected && !profileUnlinked ? (
          <p className="text-destructive text-sm">Could not load your tenancy.</p>
        ) : null}

            <h2 className="pt-1 text-lg font-bold">In progress</h2>
        {loading ? (
          <p className="text-muted-foreground text-xs">Loading your tenancy…</p>
        ) : progress.length === 0 ? (
          <p className="text-muted-foreground text-xs">Nothing is in progress.</p>
        ) : (
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {progress.map((item) => {
              const tone = statusTone(item.subtitle);
              const pill = item.subtitle.split(' · ').pop() || item.subtitle;
              return (
                <Link key={item.id} href={hrefWithFrom(item.href, 'dashboard')} className="flex w-[260px] shrink-0 items-center gap-2.5 rounded-[22px] bg-card p-3.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <Wrench className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-bold">{item.title}</span>
                    <span className="text-muted-foreground mt-0.5 block text-xs">{item.subtitle}</span>
                    <span
                      className={
                        tone === 'done'
                          ? 'mt-1.5 inline-block rounded-xl bg-[#e3f5ef] px-2 py-0.5 text-[11px] font-bold text-primary'
                          : tone === 'attention'
                            ? 'mt-1.5 inline-block rounded-xl bg-[#ffe1e1] px-2 py-0.5 text-[11px] font-bold text-destructive'
                            : 'mt-1.5 inline-block rounded-xl bg-[#fff1d6] px-2 py-0.5 text-[11px] font-bold text-[#c47b12]'
                      }
                    >
                      {pill}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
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
              {MENU.map((item) => (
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
