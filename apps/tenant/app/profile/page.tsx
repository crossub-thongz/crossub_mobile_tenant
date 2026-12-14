'use client';

import { Bell, FileText, Folder, Home, Lock, Shield, UserRound } from 'lucide-react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useAuth } from '@/components/providers/auth-provider';
import { ROUTES } from '@/constants/routes';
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

export default function ProfilePage() {
  const { user, status, logout } = useAuth();
  const name = user ? displayName(user) : 'Name not recorded';

  return (
    <TenantShell>
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">My tenancy</h1>
        {status === 'loading' ? <p className="text-muted-foreground text-sm">Loading profile…</p> : null}
        {status !== 'loading' ? (
          <Link href="/personal" className="block rounded-[18px] bg-card p-4">
            <p className="font-bold">{name}</p>
            <p className="text-muted-foreground text-xs">{user?.email || 'No email on this account'}</p>
          </Link>
        ) : null}

        <h2 className="pt-1 text-lg font-bold">My tenancy</h2>
        <section className="overflow-hidden rounded-[18px] bg-card">
          <Row href={ROUTES.PROPERTY} icon={Home} title="My properties" subtitle="Current and previous tenancies" />
          <Row href={ROUTES.LEASE} icon={FileText} title="Tenancy details" subtitle="Lease dates and rent" />
          <Row href={ROUTES.DOCUMENTS} icon={Folder} title="Documents" subtitle="Lease, reports and notices" />
          <Row href="/household" icon={UserRound} title="Household members" subtitle="Names and roles" />
        </section>

        <h2 className="pt-1 text-lg font-bold">Account & preferences</h2>
        <section className="overflow-hidden rounded-[18px] bg-card">
          <Row href="/personal" icon={UserRound} title="Personal information" subtitle="Request a correction" />
          <Row href="/notification-settings" icon={Bell} title="Notifications" subtitle="Choose your update preferences" />
          <Row href={ROUTES.SETTINGS} icon={Lock} title="Privacy & security" subtitle="Password and biometric login" />
          <Row href={ROUTES.HELP} icon={Shield} title="Help & support" subtitle="Get in touch" />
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
