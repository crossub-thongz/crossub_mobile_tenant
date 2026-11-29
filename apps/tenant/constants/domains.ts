/**
 * App addresses. The apps moved from `crossub.com.au` to `crossub.com` in Nov 2026 so search
 * engines see one domain. The old addresses keep answering (mail already sent links to them)
 * and are sent on to the new ones.
 */
export const TENANT_APP_HOST = 'tenant.crossub.com';
/** Rental application form: the same app on its own address. */
export const APPLY_APP_HOST = 'apply.crossub.com';

/** Old host → the host that replaced it. */
export const LEGACY_HOST_REDIRECTS: Readonly<Record<string, string>> = {
  'tenant.crossub.com.au': TENANT_APP_HOST,
  'apply.crossub.com.au': APPLY_APP_HOST,
};
