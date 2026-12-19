'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  CreditCard,
  KeyRound,
  List,
  LogOut,
  Menu,
  MessageCircle,
  UserRound,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { useAuth } from '@/components/providers/auth-provider';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { RentReviewNoticeAlert } from '@/components/tenant/rent-review-notice-alert';
import { Button } from '@/components/ui/button';
import { isApplicantRoute, ROUTES, SIGNED_IN_MENU } from '@/constants/routes';
import { cn, displayName } from '@/lib/utils';

const PRIMARY_NAV = [
  { href: ROUTES.ACTIVITY, label: 'Activity', icon: List, home: false },
  { href: ROUTES.MESSAGES, label: 'Inbox', icon: MessageCircle, home: false },
  { href: ROUTES.DASHBOARD, label: 'Home', icon: null, home: true },
  { href: ROUTES.ACCOUNTING, label: 'Payments', icon: CreditCard, home: false },
  { href: ROUTES.PROFILE, label: 'Profile', icon: UserRound, home: false },
] as const;

const MORE_NAV = SIGNED_IN_MENU;

const backButtonClass =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-[#D6E6E1] bg-white text-[#115B5C] transition-[transform,background-color] duration-150 ease-out hover:bg-[#edf7f3] active:scale-95';

export function PageBackButton({ href, onClick }: { href?: string; onClick?: () => void }) {
  const icon = <ArrowLeft className="size-5" strokeWidth={1.8} aria-hidden />;
  if (href) {
    return (
      <Link href={href} aria-label="Back" title="Back" className={backButtonClass}>
        {icon}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} aria-label="Back" title="Back" className={backButtonClass}>
      {icon}
    </button>
  );
}

function isActive(pathname: string, href: string): boolean {
  if (href === ROUTES.DASHBOARD) return pathname === href;
  if (href === ROUTES.ACTIVITY) {
    return (
      pathname === href ||
      pathname.startsWith('/repairs') ||
      pathname.startsWith('/inspections') ||
      pathname.startsWith('/vacating') ||
      pathname.startsWith('/rent-review') ||
      pathname.startsWith('/termination') ||
      pathname.startsWith('/renewal') ||
      pathname.startsWith('/onboarding')
    );
  }
  if (href === ROUTES.ACCOUNTING) {
    return pathname === href || pathname.startsWith(`${href}/`) || pathname.startsWith('/payments');
  }
  if (href === ROUTES.PROFILE) {
    return (
      pathname === href ||
      pathname.startsWith('/settings') ||
      pathname.startsWith('/documents') ||
      pathname.startsWith('/applications') ||
      pathname.startsWith('/faq') ||
      pathname.startsWith('/tutorial') ||
      pathname.startsWith('/lease') ||
      pathname.startsWith('/property') ||
      pathname.startsWith('/help') ||
      pathname.startsWith('/personal') ||
      pathname.startsWith('/notification-settings') ||
      pathname.startsWith('/household')
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function isTabRoot(pathname: string): boolean {
  return (
    pathname === ROUTES.DASHBOARD ||
    pathname === ROUTES.ACTIVITY ||
    pathname === ROUTES.MESSAGES ||
    pathname === ROUTES.ACCOUNTING ||
    pathname === ROUTES.PROFILE
  );
}

const BOTTOM_NAV_HEIGHT = '6.75rem';

export function TenantShell({
  children,
  title,
  backHref,
  /** Pins a bar (e.g. message compose) directly above the bottom nav — avoids a gap under in-flow inputs. */
  bottomBar,
}: {
  children: React.ReactNode;
  title?: string;
  backHref?: string;
  bottomBar?: React.ReactNode;
}) {
  const pathname = usePathname();
  const { status, user, logout } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState(56);
  const { notifications, messages } = useTenantData();
  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const unreadMessages = messages.reduce((s, m) => s + m.unread, 0);

  // Guest listing / check-in / apply must not show the signed-in bottom nav while
  // `/auth/me` is still resolving — that chrome routes people into /dashboard → login.
  const applicantMode = isApplicantRoute(pathname) && status !== 'authed';
  const tabRoot = !applicantMode && isTabRoot(pathname);
  const openInspectionGuestPath =
    pathname.includes('/check-in') || pathname.includes('/apply');
  const showRentReviewAlert =
    !applicantMode && status === 'authed' && !pathname.startsWith('/rent-review');

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (applicantMode || status !== 'guest') return;
    window.location.replace(ROUTES.LOGIN);
  }, [applicantMode, status]);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const updateHeight = () => setHeaderHeight(el.offsetHeight);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [title, moreOpen, applicantMode, tabRoot]);

  if (!applicantMode && status !== 'authed') {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg items-center justify-center bg-background px-6">
        <p className="text-muted-foreground text-sm">Checking your sign-in…</p>
      </div>
    );
  }

  const safeBottom = 'env(safe-area-inset-bottom, 0px)';
  const navOffset = `calc(${BOTTOM_NAV_HEIGHT} + ${safeBottom})`;
  const showBottomNav = !applicantMode;
  const navClearance = showBottomNav
    ? `calc(${BOTTOM_NAV_HEIGHT} + ${safeBottom} + 1rem)`
    : `calc(${safeBottom} + 1rem)`;
  const mainPaddingBottom = bottomBar
    ? showBottomNav
      ? `calc(${BOTTOM_NAV_HEIGHT} + 3.75rem + ${safeBottom} + 0.5rem)`
      : `calc(3.75rem + ${safeBottom} + 0.5rem)`
    : navClearance;

  return (
    <div className="mx-auto min-h-screen max-w-lg overflow-x-hidden bg-background">
      {tabRoot ? null : (
      <header
        ref={headerRef}
        className="fixed top-0 left-1/2 z-40 w-full max-w-lg -translate-x-1/2 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80"
      >
        <div className="flex h-14 items-center justify-between gap-2 px-4">
          {backHref ? (
            <PageBackButton href={backHref} />
          ) : (
            <Link
              href={applicantMode ? ROUTES.PROPERTIES : ROUTES.DASHBOARD}
              className="flex items-center gap-2"
            >
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <KeyRound className="size-4" />
              </div>
              <span className="text-sm font-semibold">
                {applicantMode ? 'CROSSUB Rentals' : 'CROSSUB Tenant'}
              </span>
            </Link>
          )}
          {applicantMode ? (
            openInspectionGuestPath ? null : (
              <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                <Link href={ROUTES.LOGIN}>Sign in</Link>
              </Button>
            )
          ) : (
            <div className="flex items-center gap-1">
              <Link
                href={ROUTES.NOTIFICATIONS}
                className="relative flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary"
                aria-label="Notifications"
              >
                <Bell className="size-5" />
                {unreadNotifications > 0 && (
                  <span className="bg-destructive absolute top-1 right-1 size-2 rounded-full" />
                )}
              </Link>
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                onClick={() => setMoreOpen((v) => !v)}
                aria-label="Menu"
              >
                <Menu className="size-5" />
              </Button>
            </div>
          )}
        </div>
        {title && (
          <div className="border-t border-border px-4 py-2">
            <h1 className="truncate text-base font-semibold">{title}</h1>
            {user && !applicantMode && (
              <p className="text-muted-foreground truncate text-xs">{displayName(user)}</p>
            )}
          </div>
        )}
        {!applicantMode && moreOpen && (
          <div className="border-t border-border bg-card">
            <div className="max-h-[min(55vh,18rem)] overflow-y-auto px-4 py-3">
              <p className="text-muted-foreground mb-2 text-xs font-medium uppercase">Menu</p>
              <div className="flex flex-col gap-1">
                {MORE_NAV.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMoreOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm hover:bg-secondary"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="border-t border-border px-4 py-2">
              <button
                type="button"
                onClick={() => void logout()}
                className="text-destructive hover:bg-destructive/10 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm"
              >
                <LogOut className="size-4 shrink-0" />
                Sign out
              </button>
            </div>
          </div>
        )}
      </header>
      )}
      <main
        className="px-4 py-4"
        style={{
          paddingTop: tabRoot ? 16 : headerHeight + 16,
          paddingBottom: mainPaddingBottom,
        }}
      >
        {showRentReviewAlert ? <RentReviewNoticeAlert /> : null}
        {children}
      </main>
      {bottomBar && (
        <div
          className="fixed left-1/2 z-40 w-full max-w-lg -translate-x-1/2 border-t border-border bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/90"
          style={{ bottom: showBottomNav ? navOffset : safeBottom }}
        >
          {bottomBar}
        </div>
      )}
      {showBottomNav && (
        <nav className="pointer-events-none fixed bottom-0 left-1/2 z-50 w-full max-w-lg -translate-x-1/2 px-4 pb-[max(env(safe-area-inset-bottom),10px)]">
          <div className="pointer-events-auto relative flex items-end rounded-[28px] border border-[#c6ebde] bg-white px-2 pt-3 pb-3">
            {PRIMARY_NAV.map(({ href, label, icon: Icon, home }) => {
              const active = isActive(pathname, href);
              const badge = href === ROUTES.MESSAGES && unreadMessages > 0;
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    'relative flex min-w-0 flex-1 flex-col items-center gap-1 text-[11px] font-semibold',
                    home || active ? 'text-primary' : 'text-[#9aa8a1]',
                  )}
                >
                  {home ? (
                    <span className="absolute -top-10 size-14 overflow-hidden rounded-full shadow-md">
                      <Image src="/brand/home-tab.png" alt="" width={56} height={56} className="size-14" />
                    </span>
                  ) : Icon ? (
                    <span className="relative">
                      <Icon className="size-[22px]" />
                      {badge ? (
                        <span className="bg-destructive absolute -top-0.5 -right-1 size-2 rounded-full" />
                      ) : null}
                    </span>
                  ) : null}
                  <span className={cn('truncate', home && 'mt-7')}>{label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
