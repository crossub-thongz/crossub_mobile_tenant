'use client';

import { useEffect, useState } from 'react';

import { TenantShell } from '@/components/layout/tenant-shell';
import { useAuth } from '@/components/providers/auth-provider';
import { IconCard, PageTitle, StatusChips } from '@/components/tenant/slice';
import { ROUTES } from '@/constants/routes';

const PRIVACY_URL = 'https://www.crossub.com/AU/privacy';
const TERMS_URL = 'https://www.crossub.com/AU/terms';

export default function HelpPage() {
  const { user } = useAuth();
  const [tutorialDone, setTutorialDone] = useState(false);

  useEffect(() => {
    setTutorialDone(window.localStorage.getItem('crossub_tenant_tutorial_done') === '1');
  }, []);

  const chips = [
    tutorialDone ? 'Tutorial complete' : 'Tutorial not finished',
    user?.tenancyWelcomeGuideAcknowledged ? 'Guide read' : 'Guide not read',
    ...(user ? [user.systemAccessAccepted ? 'Agreement accepted' : 'Agreement not accepted'] : []),
  ];

  return (
    <TenantShell backHref={ROUTES.PROFILE}>
      <div className="space-y-3">
        <PageTitle title="Help" />
        <StatusChips items={chips} />
        <IconCard icon="faq" title="FAQ" subtitle="Sign-in, applicants, rent, and repairs" href={ROUTES.FAQ} />
        <IconCard
          icon="tutorial"
          title="App tutorial"
          subtitle="A short walk through Home, Property, and repairs"
          href={ROUTES.TUTORIAL}
        />
        <IconCard
          icon="guide"
          title="Move-in guide"
          subtitle="What happens after an application is approved"
          href={ROUTES.ONBOARDING_GUIDE}
        />
        <IconCard
          icon="agreement"
          title="System access agreement"
          subtitle="Read and accept before you reply on the portal"
          href={ROUTES.SYSTEM_ACCESS_AGREEMENT}
        />
        <IconCard
          icon="message"
          title="Message your property manager"
          subtitle="Anything the guides do not cover"
          href={`${ROUTES.MESSAGES_NEW}?subject=${encodeURIComponent('Message your property manager')}`}
        />
        <IconCard icon="document" title="Privacy policy" subtitle="How CROSSUB handles personal information" href={PRIVACY_URL} />
        <IconCard icon="document" title="Terms of use" subtitle="The terms on the CROSSUB website" href={TERMS_URL} />
      </div>
    </TenantShell>
  );
}
