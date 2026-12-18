'use client';

import { Bell, Calendar, ChevronRight, CreditCard, Folder, Home, KeyRound, LogOut, MessageCircle, Wrench, type LucideIcon } from 'lucide-react';
import Link from 'next/link';

import { TenantShell } from '@/components/layout/tenant-shell';
import { PropertySwitchBar } from '@/components/tenant/property-switch-bar';
import { useAuth } from '@/components/providers/auth-provider';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { ROUTES, repairDetail, rentReviewDetail, routineInspection } from '@/constants/routes';
import { hrefWithFrom } from '@/lib/back-navigation';
import { findPendingRentReview } from '@/lib/rent-review';
import { isActiveMaintenanceRequest } from '@/lib/maintenance-request-filters';
import { findUrgentRoutineInspection, needsRoutineInspectionAction } from '@/lib/routine-inspection';
import { belongsToLease } from '@/lib/tenant-selection';
import { displayName, formatCurrency, formatDate } from '@/lib/utils';

const MOVE_IN = ['deposit', 'bond', 'lease_signing', 'key_pickup'] as const;

type HomeItem = {
  id: string;
  title: string;
  detail: string;
  href: string;
  action: string;
};

function isFuture(value: string | null | undefined): boolean {
  if (!value) return false;
  const time = new Date(value).getTime();
  return Number.isFinite(time) && time > Date.now();
}

function closedInspection(status: string): boolean {
  const value = status.toLowerCase();
  return value.includes('complete') || value.includes('cancel') || value.includes('publish');
}

function inspectionTitle(type: string): string {
  if (type === 'routine') return 'Routine inspection';
  if (type === 'ingoing') return 'Ingoing inspection';
  if (type === 'open') return 'Open inspection';
  return 'Outgoing inspection';
}

function SectionHeading({ title, href }: { title: string; href?: string }) {
  return (
    <div className="flex items-center justify-between px-0.5 pt-2">
      <h2 className="text-[17px] font-bold text-[#073F5D]">{title}</h2>
      {href ? (
        <Link href={href} className="text-[13px] font-semibold text-[#00785c]">
          View all
        </Link>
      ) : null}
    </div>
  );
}

function iconFor(item: HomeItem): LucideIcon {
  const title = item.title.toLowerCase();
  if (item.id === 'arrears') return CreditCard;
  if (item.id === 'onboarding' || title.includes('key')) return KeyRound;
  if (title.includes('inspection')) return Home;
  if (title.includes('review')) return Home;
  if (title.includes('lease') || title.includes('vacat')) return LogOut;
  return Wrench;
}

function actionLabel(detail: string, id: string): string {
  const value = detail.toLowerCase();
  if (value.includes('photo')) return 'Upload photo →';
  if (value.includes('complete')) return 'Confirm the work →';
  if (value.includes('time')) return 'Respond to the time →';
  if (value.includes('responsib')) return 'Confirm responsibility →';
  if (value.includes('self-inspection') || value.includes('begin')) return 'Begin inspection →';
  if (id === 'onboarding' || value.includes('key') || value.includes('checklist')) return 'Open checklist →';
  if (value.includes('proposed') || value.includes('review')) return 'Review notice →';
  if (value.includes('vacat') || id === 'arrears') return id === 'arrears' ? 'View amount →' : 'View notice →';
  return 'Open →';
}

function TaskRow({ item }: { item: HomeItem }) {
  const Icon = iconFor(item);
  return (
    <Link href={hrefWithFrom(item.href, 'dashboard')} className="flex items-center gap-[11px] border-t border-[#e6eeeb] py-3.5 first:border-t-0">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#edf7f3] text-[#116750]">
        <Icon className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-snug font-bold text-[#073F5D]">{item.title}</span>
        {item.detail ? <span className="mt-[3px] block text-[13px] text-[#607673]">{item.detail}</span> : null}
      </span>
      <ChevronRight className="size-4 shrink-0 text-[#849b99]" />
    </Link>
  );
}

function AttentionCard({ item }: { item: HomeItem }) {
  const Icon = iconFor(item);
  const href = hrefWithFrom(item.href, 'dashboard');
  return (
    <section className="rounded-[20px] border border-[#f0dfb9] bg-[#fffdf7] px-[15px] py-3.5">
      <Link href={href} className="flex items-center gap-[11px]">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#fff1d3] text-[#9c5a06]">
          <Icon className="size-[18px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] leading-snug font-bold text-[#007e60]">{item.title}</span>
          {item.detail ? <span className="mt-[3px] block text-[13px] text-[#607673]">{item.detail}</span> : null}
        </span>
        <ChevronRight className="size-4 shrink-0 text-[#849b99]" />
      </Link>
      <Link href={href} className="mt-[11px] ml-[47px] block text-[13px] font-semibold text-[#00785c]">
        {item.action}
      </Link>
    </section>
  );
}

function TaskGroup({ items }: { items: HomeItem[] }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-[#dfebe7] bg-white px-[17px] shadow-[0_3px_9px_#164e3904]">
      {items.map((item) => (
        <TaskRow key={item.id} item={item} />
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const data = useTenantData();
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
    leasingOnboarding,
  } = data;

  const propertyRepairs = maintenance.filter((item) => belongsToLease(item, lease));
  const propertyInspections = inspections.filter((item) => belongsToLease(item, lease));
  const propertyRoutines = routineInspections.filter((item) => belongsToLease(item, lease));
  const propertyReviews = rentReviews.filter((item) => belongsToLease(item, lease));
  const openRepairs = propertyRepairs.filter(isActiveMaintenanceRequest);
  const needsCompletion = openRepairs.find((item) => item.completionApprovalPending || item.scheduleApprovalPending || item.responsibilityAckRequired);
  const pendingReview = findPendingRentReview(propertyReviews);
  const urgentRoutine = findUrgentRoutineInspection(propertyRoutines);
  const routineNeedsAction = urgentRoutine ? needsRoutineInspectionAction(urgentRoutine) : false;
  const onboardingForLease = Boolean(leasingOnboarding && belongsToLease(leasingOnboarding, lease));
  const onboardingOpen =
    onboardingForLease &&
    onboardingSteps.some((step) => MOVE_IN.includes(step.id as (typeof MOVE_IN)[number]) && step.status !== 'completed');
  const unreadNotices = notifications.some((item) => !item.read);
  const name = user ? displayName(user) : '';
  const requiredIds = new Set<string>();

  const required: HomeItem[] = [];
  if (arrears && arrears.stage !== 'resolved' && data.showsLedger) {
    required.push({
      id: 'arrears',
      title: 'Rent past the paid-to date',
      detail: `Due on ${formatDate(arrears.dueDate)} · ${formatCurrency(arrears.outstandingAmount)}`,
      href: ROUTES.ACCOUNTING,
      action: 'View amount →',
    });
  }
  if (routineNeedsAction && urgentRoutine) {
    requiredIds.add(urgentRoutine.id);
    const routineDetail = urgentRoutine.flow === 'self' ? 'Begin your self-inspection' : urgentRoutine.scheduledAt ? formatDate(urgentRoutine.scheduledAt) : 'Open the visit';
    required.push({
      id: urgentRoutine.id,
      title: 'Routine inspection',
      detail: routineDetail,
      href: routineInspection(urgentRoutine.id),
      action: actionLabel(routineDetail, urgentRoutine.id),
    });
  }
  if (onboardingOpen) {
    required.push({
      id: 'onboarding',
      title: 'Move-in checklist',
      detail: 'Deposit, bond, lease, and keys',
      href: ROUTES.ONBOARDING,
      action: 'Open checklist →',
    });
  }
  if (pendingReview) {
    required.push({
      id: pendingReview.id,
      title: 'Rent review',
      detail: `Proposed ${formatCurrency(pendingReview.proposedRentWeekly)} / week`,
      href: rentReviewDetail(pendingReview.id),
      action: 'Review notice →',
    });
  }
  if (vacatingCase && vacatingCase.status === 'open') {
    required.push({
      id: vacatingCase.id,
      title: 'End of lease',
      detail: vacatingCase.vacatingDate ? formatDate(vacatingCase.vacatingDate) : 'Date on the notice',
      href: ROUTES.TERMINATION,
      action: 'View notice →',
    });
  }
  if (needsCompletion) {
    requiredIds.add(needsCompletion.id);
    const repairDetailText = needsCompletion.completionApprovalPending ? 'Confirm the work is complete' : needsCompletion.scheduleApprovalPending ? 'Respond to the proposed time' : 'Confirm responsibility';
    required.push({
      id: needsCompletion.id,
      title: needsCompletion.description || needsCompletion.category,
      detail: repairDetailText,
      href: repairDetail(needsCompletion.id),
      action: actionLabel(repairDetailText, needsCompletion.id),
    });
  }

  const upcoming = propertyInspections
    .filter((item) => !closedInspection(item.status) && isFuture(item.scheduledAt) && !requiredIds.has(item.id))
    .slice(0, 2)
    .map((item) => ({
      id: item.id,
      title: inspectionTitle(item.type),
      detail: item.scheduledAt ? formatDate(item.scheduledAt) : item.status,
      href: item.href,
      action: '',
    }));
  const upcomingIds = new Set(upcoming.map((item) => item.id));

  const inProgress = [
    ...openRepairs
      .filter((item) => !requiredIds.has(item.id))
      .map((item) => ({
        id: item.id,
        title: item.description || item.category,
        detail: item.urgency === 'urgent' ? `Urgent · ${item.statusLabel}` : item.statusLabel,
        href: repairDetail(item.id),
        action: '',
      })),
    ...propertyInspections
      .filter((item) => !closedInspection(item.status) && !requiredIds.has(item.id) && !upcomingIds.has(item.id))
      .map((item) => ({
        id: item.id,
        title: inspectionTitle(item.type),
        detail: [item.status, item.scheduledAt ? formatDate(item.scheduledAt) : ''].filter(Boolean).join(' · '),
        href: item.href,
        action: '',
      })),
  ].slice(0, 3);

  const recent = [
    ...propertyRepairs
      .filter((item) => !isActiveMaintenanceRequest(item))
      .map((item) => ({
        id: item.id,
        title: item.description || item.category,
        detail: item.statusLabel,
        href: repairDetail(item.id),
        action: '',
      })),
    ...propertyInspections
      .filter((item) => closedInspection(item.status))
      .map((item) => ({
        id: item.id,
        title: inspectionTitle(item.type),
        detail: item.status,
        href: item.href,
        action: '',
      })),
  ].slice(0, 2);

  const caughtUp = !loading && required.length === 0 && upcoming.length === 0 && inProgress.length === 0;
  const actions = [
    { icon: Wrench, title: 'Report issue', href: '/repairs/new' },
    { icon: MessageCircle, title: 'Message', href: ROUTES.MESSAGES_NEW },
    { icon: Calendar, title: 'Inspections', href: `${ROUTES.ACTIVITY}?filter=All&category=Inspections` },
    { icon: Folder, title: 'Documents', href: ROUTES.DOCUMENTS },
  ];

  return (
    <TenantShell>
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <h1 className="min-w-0 flex-1 truncate text-[27px] leading-tight font-bold text-[#073F5D]">{name ? `Hi, ${name}` : 'Hi'}</h1>
          <Link href={ROUTES.NOTIFICATIONS} aria-label="Notifications" className="relative flex size-10 items-center justify-center rounded-[14px] border border-[#deebe7] bg-white text-[#073F5D]">
            <Bell className="size-5" />
            {unreadNotices ? <span className="absolute top-1.5 right-1.5 size-[7px] rounded-full bg-[#00ad81] ring-2 ring-white" /> : null}
          </Link>
        </div>

        {loading ? <p className="text-muted-foreground text-sm">Loading your tenancy…</p> : lease ? <PropertySwitchBar /> : <p className="text-muted-foreground text-sm">No property linked</p>}

        <div className="grid grid-cols-4 gap-[3px] pt-1 pb-1">
          {actions.map((action) => (
            <Link key={action.title} href={action.href} className="flex flex-col items-center text-center text-[11px] leading-4 font-semibold text-[#073F5D]">
              <span className="mb-1.5 flex size-[46px] items-center justify-center rounded-2xl border border-[#dcece6] bg-white text-[#00856b]">
                <action.icon className="size-5" />
              </span>
              {action.title}
            </Link>
          ))}
        </div>

        {!loading && !apiConnected && !profileUnlinked ? <p className="text-destructive text-sm">Could not load your tenancy.</p> : null}

        {required.length > 0 ? (
          <section className="space-y-2">
            <SectionHeading title="Action required" />
            {required.map((item) => (
              <AttentionCard key={item.id} item={item} />
            ))}
          </section>
        ) : null}

        {upcoming.length > 0 ? (
          <section className="space-y-2">
            <SectionHeading title="Upcoming" href={`${ROUTES.ACTIVITY}?filter=Upcoming`} />
            <TaskGroup items={upcoming} />
          </section>
        ) : null}

        {inProgress.length > 0 ? (
          <section className="space-y-2">
            <SectionHeading title="In progress" href={`${ROUTES.ACTIVITY}?filter=Active`} />
            <TaskGroup items={inProgress} />
          </section>
        ) : null}

        {caughtUp ? (
          <section className="rounded-[17px] bg-white px-4 py-8 text-center">
            <p className="text-lg font-bold text-[#073F5D]">You’re all caught up</p>
            <p className="text-muted-foreground mt-1 text-sm">No pending actions or upcoming appointments.</p>
          </section>
        ) : null}

        {caughtUp && recent.length > 0 ? (
          <section className="space-y-2">
            <SectionHeading title="Recently completed" href={`${ROUTES.ACTIVITY}?filter=Completed`} />
            <TaskGroup items={recent} />
          </section>
        ) : null}
      </div>
    </TenantShell>
  );
}
