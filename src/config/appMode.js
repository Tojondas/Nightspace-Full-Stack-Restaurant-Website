export function getAppMode() {
  const configured = (import.meta.env.VITE_APP_MODE || 'combined').trim().toLowerCase();
  if (configured === 'public' || configured === 'admin') {
    return configured;
  }

  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase();
    const explicitAdminHost = (import.meta.env.VITE_ADMIN_HOSTNAME || '').trim().toLowerCase();
    if ((explicitAdminHost && host === explicitAdminHost) || host.startsWith('admin.')) {
      return 'admin';
    }
  }

  return 'combined';
}

export function isAdminRoute() {
  const mode = getAppMode();
  if (mode === 'admin') return true;
  if (mode === 'public') return false;
  if (typeof window === 'undefined') return false;

  const { pathname, hash } = window.location;
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  return cleanPath === '/admin' || cleanPath.startsWith('/admin/') || hash.startsWith('#/admin');
}

export function getPublicSiteUrl() {
  const configured = (import.meta.env.VITE_PUBLIC_SITE_URL || '').trim();
  if (configured) return configured;
  return '/';
}

export function getAdminRedirectUrl() {
  if (typeof window === 'undefined') return '/admin';
  const mode = getAppMode();
  return mode === 'admin' ? `${window.location.origin}/` : `${window.location.origin}/admin`;
}
