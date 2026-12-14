'use client';

import { TenantShell } from '@/components/layout/tenant-shell';
import { ChangePasswordForm } from '@/components/tenant/change-password-form';
import { ROUTES } from '@/constants/routes';

export default function PasswordPage() {
  return (
    <TenantShell title="Password" backHref={ROUTES.SETTINGS}>
      <ChangePasswordForm />
    </TenantShell>
  );
}
