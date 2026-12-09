'use client';

import { useRouter } from 'next/navigation';

import { TenantShell } from '@/components/layout/tenant-shell';
import { PageTitle, StepCard, type SliceName } from '@/components/tenant/slice';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

const STEPS: { icon: SliceName; title: string; body: string; href: string }[] = [
  { icon: 'home', title: 'Home', body: 'Summary cards for the property, inspections, repairs, rent, and messages.', href: ROUTES.DASHBOARD },
  { icon: 'property', title: 'Property', body: 'Your lease address, rent, and key dates.', href: ROUTES.PROPERTY },
  { icon: 'repairs', title: 'Repairs', body: 'Report an issue and follow it until the work is done.', href: '/repairs/new' },
  { icon: 'rentReview', title: 'Rent review', body: 'When a notice arrives, read the proposed rent and respond from the app.', href: ROUTES.RENT_REVIEW },
  { icon: 'newTenants', title: 'New tenants', body: 'Apply from a listing, finish onboarding, collect keys, then confirm the ingoing report.', href: ROUTES.PROPERTIES },
];

export default function TutorialPage() {
  const router = useRouter();

  const finish = () => {
    window.localStorage.setItem('crossub_tenant_tutorial_done', '1');
    router.push(ROUTES.DASHBOARD);
  };

  return (
    <TenantShell backHref={ROUTES.HELP}>
      <div className="space-y-3">
        <PageTitle title="How to use the app" subtitle="A short tour for a new registration" />
        {STEPS.map((step, index) => (
          <StepCard key={step.title} index={index + 1} icon={step.icon} title={step.title} body={step.body} href={step.href} />
        ))}
        <Button className="mt-2 h-12 w-full rounded-3xl" onClick={finish}>
          Got it — go to Home
        </Button>
      </div>
    </TenantShell>
  );
}
