/**
 * Links from Supabase emails can arrive as `miva:///auth-callback?error=…#error=…&sb=`: a third slash and the
 * same values again after `#`. Expo Router then found no screen ("Unmatched Route", seen on a phone 2026-12-21).
 * Every auth link goes to /auth-callback with its query; values that only came after `#` become the query.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    if (!/auth-callback/.test(path)) return path;
    const [beforeHash, hash = ''] = path.split('#');
    const query = beforeHash.includes('?') ? beforeHash.slice(beforeHash.indexOf('?') + 1) : '';
    const params = new URLSearchParams(query);
    new URLSearchParams(hash).forEach((v, k) => {
      if (k !== 'sb' && !params.has(k)) params.set(k, v);
    });
    const qs = params.toString();
    return `/auth-callback${qs ? `?${qs}` : ''}`;
  } catch {
    return '/auth-callback';
  }
}
