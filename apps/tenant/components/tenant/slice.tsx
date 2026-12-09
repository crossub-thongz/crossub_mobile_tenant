import Link from 'next/link';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

const FILES = {
  faq: 'faq-icon.png',
  tutorial: 'app-tutorial-icon.png',
  guide: 'move-in-guide-icon.png',
  agreement: 'syetem-access-agreement-icon.png',
  message: 'message-your-property-manager-icon.png',
  account: 'account-and-sign-in-icon.png',
  applying: 'applying-and-move-in-icon.png',
  leaseFaq: 'lease-rent-and-repairs-icon.png',
  openTutorial: 'open-the-app-tutotial-icon.png',
  send: 'send-a-message-icon.png',
  home: 'home-icon.png',
  property: 'property-icon.png',
  repairs: 'repairs-icon.png',
  rentReview: 'rent-review-icon.png',
  newTenants: 'new-tenants-icon.png',
  yourProperty: '1-your-property-icon.png',
  checklist: '2-onboarding-checklist-icon.png',
  uploadProofStep: '3-upload-proof-icon.png',
  inspection: '4-move-in-inspection-icon.png',
  dayToDay: '5-day-to-day-tenancy-icon.png',
  document: 'document-icon.png',
  n1: '1.png',
  n2: '2.png',
  n3: '3.png',
  n4: '4.png',
  n5: '5.png',
  n6: '6.png',
} as const;

export type SliceName = keyof typeof FILES;

const NUMBERS: SliceName[] = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];

export function SliceIcon({ name, size = 28, className }: { name: SliceName; size?: number; className?: string }) {
  return (
    // Slice art is a fixed PNG, not a content image.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/slice/${FILES[name]}`}
      alt=""
      width={size}
      height={size}
      className={cn('shrink-0 object-contain', className)}
      style={{ width: size, height: size }}
    />
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-1 space-y-1.5">
      <h1 className="text-[32px] leading-tight font-bold tracking-tight text-[#17324a]">{title}</h1>
      {subtitle ? <p className="text-[15px] leading-snug text-[#607068]">{subtitle}</p> : null}
    </div>
  );
}

export function StatusChips({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span key={item} className="rounded-full bg-card px-3 py-1.5 text-[13px] font-semibold text-[#5d6b64]">
          {item}
        </span>
      ))}
    </div>
  );
}

export function IconCard({
  icon,
  title,
  subtitle,
  href,
}: {
  icon: SliceName;
  title: string;
  subtitle?: string;
  href: string;
}) {
  const className = 'flex items-center gap-3 rounded-[22px] bg-card px-3.5 py-3.5';
  const body = (
    <>
      <SliceIcon name={icon} size={42} />
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold text-[#17324a]">{title}</span>
        {subtitle ? <span className="mt-0.5 block text-[13px] leading-[18px] text-[#7b8b84]">{subtitle}</span> : null}
      </span>
      <span className="text-[#c5d0ca]" aria-hidden>
        ›
      </span>
    </>
  );
  if (href.startsWith('http')) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {body}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {body}
    </Link>
  );
}

export function StepCard({
  index,
  icon,
  title,
  body,
  href,
}: {
  index: number;
  icon: SliceName;
  title: string;
  body: string;
  href?: string;
}) {
  const inner = (
    <>
      <span className="relative size-[46px] shrink-0">
        <SliceIcon name={icon} size={42} />
        {index >= 1 && index <= NUMBERS.length ? (
          <SliceIcon name={NUMBERS[index - 1]} size={18} className="absolute -top-0.5 -right-1" />
        ) : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold text-[#17324a]">{title}</span>
        <span className="mt-0.5 block text-[13px] leading-[18px] text-[#7b8b84]">{body}</span>
      </span>
      {href ? (
        <span className="text-[#c5d0ca]" aria-hidden>
          ›
        </span>
      ) : null}
    </>
  );
  const className = 'flex items-center gap-3 rounded-[22px] bg-card px-3.5 py-3.5';
  if (!href) return <div className={className}>{inner}</div>;
  if (href.startsWith('http')) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {inner}
    </Link>
  );
}

export function PropertyCard({ address, status }: { address: string; status?: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-[18px] bg-[#e7f6ef] px-3 py-3">
      <SliceIcon name="property" size={36} />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-[#7b8b84]">Current property</p>
        <p className="text-[15px] font-bold text-[#17324a]">{address}</p>
      </div>
      {status ? (
        <span className="rounded-full bg-[#dff6ea] px-2.5 py-1 text-xs font-bold text-[#206f52]">{status}</span>
      ) : null}
    </div>
  );
}

export function Panel({ children }: { children: ReactNode }) {
  return <section className="space-y-3 rounded-[22px] bg-card p-4">{children}</section>;
}
