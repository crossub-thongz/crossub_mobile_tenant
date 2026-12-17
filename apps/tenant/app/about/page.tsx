import Link from 'next/link';

import { TenantShell } from '@/components/layout/tenant-shell';
import { ROUTES } from '@/constants/routes';

const PRIVACY_URL = 'https://www.crossub.com/AU/privacy';
const TERMS_URL = 'https://www.crossub.com/AU/terms';

export default function AboutPage() {
  return (
    <TenantShell title="About Crossub" backHref={ROUTES.PROFILE}>
      <div className="space-y-3">
        <section className="rounded-[18px] bg-card p-4">
          <h2 className="text-lg font-bold">CROSSUB</h2>
          <p className="text-muted-foreground mt-2 text-sm">Property management for your tenancy.</p>
        </section>
        <Link href={PRIVACY_URL} className="block rounded-[18px] bg-card px-4 py-4 text-sm font-semibold">
          Privacy policy
        </Link>
        <Link href={TERMS_URL} className="block rounded-[18px] bg-card px-4 py-4 text-sm font-semibold">
          Terms of use
        </Link>
      </div>
    </TenantShell>
  );
}
