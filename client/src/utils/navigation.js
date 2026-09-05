/**
 * Dynamic Main Club Site URL Resolver
 * Removes 'apply.' from whatever the current domain is to route seamlessly
 * back to the primary club site without hardcoded hostnames.
 */
export const getMainSiteUrl = () => {
  if (typeof window === 'undefined') {
    return 'https://codelabs.mxhl.in';
  }

  if (import.meta.env && import.meta.env.VITE_MAIN_SITE_URL) {
    return import.meta.env.VITE_MAIN_SITE_URL;
  }

  const hostname = window.location.hostname;
  const protocol = window.location.protocol || 'https:';

  // Localhost development fallback
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'https://codelabs.mxhl.in';
  }

  // If on an apply. subdomain, strip it to get the main site domain
  if (hostname.startsWith('apply.')) {
    return `${protocol}//${hostname.replace(/^apply\./, '')}`;
  }

  return `${protocol}//${hostname}`;
};
