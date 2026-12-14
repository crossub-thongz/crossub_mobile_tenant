'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useAuth } from '@/components/providers/auth-provider';
import { useTenantData } from '@/components/providers/tenant-data-provider';
import { PageTitle, PropertyCard, StepCard, type SliceName } from '@/components/tenant/slice';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { acknowledgeTenancyWelcomeGuide } from '@/lib/crossub-api/tenant-account-client';
import { belongsToLease } from '@/lib/tenant-selection';
import { needsTenancyWelcomeGuide } from '@/lib/tenant-post-auth';

const STEPS: { icon: SliceName; title: string; body: string }[] = [
  { icon: 'yourProperty', title: 'Your property', body: 'Address, rent, and key dates appear after approval.' },
  { icon: 'checklist', title: 'Onboarding checklist', body: 'Deposit, bond, lease signing, and key collection stay in order.' },
  { icon: 'uploadProofStep', title: 'Upload proof', body: 'Send deposit and bond receipts when requested.' },
  { icon: 'inspection', title: 'Move-in inspection', body: 'Confirm the ingoing report once scheduled by your agent.' },
  { icon: 'dayToDay', title: 'Day-to-day tenancy', body: 'Repairs, accounting, and messages unlock after you move in.' },
];

export default function OnboardingGuidePage() {
  const router = useRouter();
  const { user, status, refresh } = useAuth();
  const { leasingOnboarding, lease } = useTenantData();
  const [submitting, setSubmitting] = useState(false);
  const onboardingForLease = Boolean(leasingOnboarding && belongsToLease(leasingOnboarding, lease));
  const address = lease?.propertyAddress || leasingOnboarding?.propertyAddress || 'Your tenancy';

  const finish = async () => {
    if (status !== 'authed' || !user) {
      router.push(ROUTES.ONBOARDING);
      return;
    }
    if (!needsTenancyWelcomeGuide(user)) {
      router.push(ROUTES.ONBOARDING);
      return;
    }
    setSubmitting(true);
    try {
      await acknowledgeTenancyWelcomeGuide();
      await refresh();
      router.push(ROUTES.ONBOARDING);
    } catch {
      toast.error('Could not save your confirmation. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="text-primary size-8 animate-spin" />
      </div>
    );
  }

  return (
    <TenantShell backHref={ROUTES.HELP}>
      <div className="space-y-3">
        <PageTitle title="Welcome to your tenancy" />
        <PropertyCard address={address} status={onboardingForLease ? 'Approved' : undefined} />
        <p className="text-base font-bold text-[#17324a]">Here is what to expect as you move in:</p>
        {STEPS.map((step, index) => (
          <StepCard key={step.title} index={index + 1} icon={step.icon} title={step.title} body={step.body} href={ROUTES.ONBOARDING} />
        ))}
        <Button className="mt-2 h-12 w-full rounded-3xl" disabled={submitting} onClick={() => void finish()}>
          {submitting ? <Loader2 className="size-4 animate-spin" /> : 'Continue to the checklist'}
        </Button>
      </div>
    </TenantShell>
  );
}
