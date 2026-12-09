import { TenantShell } from '@/components/layout/tenant-shell';

export default function HouseholdPage() {
  return (
    <TenantShell title="Household members" backHref="/profile">
      <p className="text-muted-foreground text-sm">Household members are not available.</p>
    </TenantShell>
  );
}
