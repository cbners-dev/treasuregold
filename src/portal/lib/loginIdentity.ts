/**
 * Sign-in identities for school-issued student and parent accounts.
 *
 * Supabase Auth requires an email address for every email/password account,
 * but students sign in with their admission number (e.g. TGKA/2026/001) and
 * parents with a school-issued username (e.g. TGKA/2026/001-P). Those public
 * identifiers are mapped deterministically to internal addresses so the login
 * form can accept either an email or the school-issued username.
 */
export const STUDENT_LOGIN_DOMAIN = 'students.treasuregold.edu.ng';
export const PARENT_LOGIN_DOMAIN = 'parents.treasuregold.edu.ng';

/** Convert a school-issued username into the local part used by Supabase Auth. */
export function compactLoginName(identifier: string): string {
  return identifier
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

/** Map what a person types on the login form to their Supabase Auth email.
 *  Email addresses are passed straight through; admission numbers and parent
 *  usernames are converted to their deterministic internal addresses. */
export function loginEmailFor(identifier: string): string {
  const trimmed = identifier.trim();
  if (!trimmed) return '';
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  const compact = compactLoginName(trimmed);
  if (!compact) return '';
  const domain = compact.endsWith('-p') ? PARENT_LOGIN_DOMAIN : STUDENT_LOGIN_DOMAIN;
  return `${compact}@${domain}`;
}
