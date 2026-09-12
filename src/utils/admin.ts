/**
 * Shared admin identity: super admins by verified email (bootstrap mechanism
 * for the first login, when the `admins/{uid}` collection is still empty).
 * Single source of truth — was copy-pasted across admin/blog/support stores.
 */
export const SUPER_ADMIN_EMAILS: string[] = (import.meta.env.VITE_ADMIN_EMAILS ?? '')
  .split(',')
  .map((email: string) => email.trim().toLowerCase())
  .filter(Boolean);

/** True when the email belongs to a super admin (case-insensitive). */
export const isSuperAdminEmail = (email: string): boolean =>
  SUPER_ADMIN_EMAILS.includes(email.trim().toLowerCase());
