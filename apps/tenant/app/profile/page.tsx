'use client';

import { Bell, FileText, Folder, HelpCircle, Home, Info, MessageCircle, Shield, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import type { LucideIcon } from 'lucide-react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { PropertySwitchBar } from '@/components/tenant/property-switch-bar';
import { useAuth } from '@/components/providers/auth-provider';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { ROUTES } from '@/constants/routes';
import { isCurrentTenancy } from '@/lib/tenant-selection';
import { displayName } from '@/lib/utils';

function Row({ href, icon: Icon, title, subtitle }: { href: string; icon: LucideIcon; title: string; subtitle?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
      <Icon className="size-5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        {subtitle ? <span className="text-muted-foreground block text-xs">{subtitle}</span> : null}
      </span>
    </Link>
  );
}

function initials(name: string): string {
  const parts = name.split(/\s+/).filter((part) => part && !/^not$/i.test(part) && !/^recorded$/i.test(part) && !/^name$/i.test(part));
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';
}

export default function ProfilePage() {
  const { user, status, logout } = useAuth();
  const { tenancies, lease, selectTenancy, notifications } = useTenantData();
  const current = tenancies.filter((item) => isCurrentTenancy(item.status));
  const shown = current.find((item) => item.id === lease?.id) ?? current[0] ?? null;
  const name = user ? displayName(user) : 'Name not recorded';

  useEffect(() => {
    if (shown && lease?.id !== shown.id) selectTenancy(shown.id);
  }, [lease?.id, shown, selectTenancy]);

  return (
    <TenantShell>
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h1 className="min-w-0 flex-1 text-[27px] font-bold tracking-tight text-[#073F5D]">Profile</h1>
          <Link href={ROUTES.NOTIFICATIONS} aria-label="Notifications" className="relative flex size-10 items-center justify-center rounded-[14px] border border-[#deebe7] bg-white text-[#073F5D]">
            <Bell className="size-5" />
            {notifications.some((item) => !item.read) ? <span className="absolute top-1.5 right-1.5 size-[7px] rounded-full bg-[#00ad81] ring-2 ring-white" /> : null}
          </Link>
        </div>
        {status === 'loading' ? <p className="text-muted-foreground text-sm">Loading profile…</p> : null}
        {current.length > 0 ? (
          <PropertySwitchBar />
        ) : status !== 'loading' ? (
          <p className="text-muted-foreground text-sm">No current property on this account.</p>
        ) : null}

        {status !== 'loading' ? (
          <Link href="/personal" className="flex items-center gap-3 rounded-[18px] bg-card p-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#0d9974] text-sm font-semibold text-white">
              {initials(name)}
            </span>
            <span>
              <span className="block text-[17px] font-bold">{name}</span>
              <span className="text-muted-foreground block text-xs">{user?.email || 'No email on this account'}</span>
            </span>
          </Link>
        ) : null}

        <section className="overflow-hidden rounded-[18px] bg-card">
          <Row
            href={ROUTES.PROPERTY}
            icon={Home}
            title="My properties"
            subtitle={current.length > 0 ? `${current.length} current` : tenancies.length > 0 ? 'Previous tenancies' : 'None on this account'}
          />
        </section>

        {shown ? (
          <>
            <h2 className="pt-1 text-[15px] font-bold">My tenancy</h2>
            <section className="overflow-hidden rounded-[18px] bg-card">
              <Row href={ROUTES.LEASE} icon={FileText} title="Tenancy details" subtitle="Lease dates and rent" />
              <Row href="/household" icon={UserRound} title="Household members" subtitle="Names and roles" />
              <Row href={ROUTES.DOCUMENTS} icon={Folder} title="Documents" subtitle="Lease, reports and notices" />
            </section>
          </>
        ) : null}

        <h2 className="pt-1 text-[15px] font-bold">Account settings</h2>
        <section className="overflow-hidden rounded-[18px] bg-card">
          <Row href="/notification-settings" icon={Bell} title="Notification preferences" subtitle="Updates for this device" />
          <Row href={ROUTES.SETTINGS} icon={Shield} title="Privacy & security" subtitle="Password and signed-in devices" />
        </section>

        <h2 className="pt-1 text-[15px] font-bold">Support</h2>
        <section className="overflow-hidden rounded-[18px] bg-card">
          {shown ? (
            <Row
              href={`${ROUTES.MESSAGES_NEW}?subject=${encodeURIComponent('Message your property manager')}`}
              icon={MessageCircle}
              title="Contact property manager"
              subtitle="For this property"
            />
          ) : null}
          <Row href={ROUTES.HELP} icon={HelpCircle} title="Help centre" subtitle="FAQ, tutorial and policies" />
          <Row href="/about" icon={Info} title="About Crossub" />
        </section>

        <button
          type="button"
          onClick={() => void logout()}
          className="flex min-h-12 w-full items-center justify-center rounded-3xl border border-destructive bg-card text-sm font-bold text-destructive"
        >
          Sign out
        </button>
      </div>
    </TenantShell>
  );
}
