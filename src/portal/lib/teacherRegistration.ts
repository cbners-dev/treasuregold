import { supabase } from './supabase';

export type TeacherDivision = 'NURSERY_PRIMARY' | 'HIGH_SCHOOL';

export interface TeacherRegistrationInput {
  name: string;
  email: string;
  phone: string;
  division: TeacherDivision;
  title: string;
  password: string;
}

export interface PendingTeacherRegistration {
  id: string;
  email: string;
  name: string;
  phone: string;
  division: TeacherDivision | 'ALL';
  title: string;
  createdAt: string;
}

export interface IssuedTeacherToken {
  email: string;
  token: string;
  expiresInMinutes: number;
}

function authErrorMessage(message?: string | null): string {
  const text = (message ?? '').trim();
  if (/already registered|already exists|user already/i.test(text)) {
    return 'An account with this email already exists. Sign in, or use "Verify teacher account" if you have not verified it yet.';
  }
  if (/token|otp|expired|invalid/i.test(text)) {
    return 'That verification token is invalid or has expired. Request a new token or ask the school administrator for one.';
  }
  if (/rate limit|too many/i.test(text)) {
    return 'Too many verification emails have been requested. Please wait a few minutes or ask the school administrator for a token.';
  }
  if (/password/i.test(text)) {
    return text;
  }
  if (/failed to fetch|network|load failed/i.test(text)) {
    return 'Could not reach the server. Check your connection and try again.';
  }
  return text || 'Something went wrong. Please try again.';
}

/**
 * Create a teacher's own Supabase account. The account starts unconfirmed;
 * Supabase emails an 8-digit verification token. The database trigger promotes
 * the profile from APPLICANT to TEACHER only once the email is confirmed.
 */
export async function registerTeacher(
  input: TeacherRegistrationInput,
): Promise<{
  success: boolean;
  error?: string;
  alreadyRegistered?: boolean;
  emailSent?: boolean;
}> {
  if (!supabase) {
    return { success: false, error: 'Teacher registration is unavailable while the portal is offline.' };
  }
  const email = input.email.trim().toLowerCase();
  const displayName = input.name.trim();
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/portal/login?verified=1` : undefined;

  const { data, error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      data: {
        name: displayName,
        phone: input.phone.trim(),
        division: input.division,
        title: input.title.trim(),
        requested_role: 'TEACHER',
      },
      emailRedirectTo: redirectTo,
    },
  });

  if (error) {
    const code = String((error as { code?: string }).code ?? '');
    const rateLimited =
      /rate limit|over_email_send/i.test(`${code} ${error.message ?? ''}`) ||
      Number((error as { status?: number }).status) === 429;
    if (rateLimited) {
      // Supabase's built-in mail sender allows only a couple of messages per
      // hour without custom SMTP. Create the same unconfirmed account through
      // the server function so registration still succeeds; the teacher can
      // resend the email later or use an administrator-supplied token.
      const fallback = await supabase.functions.invoke('teacher-register', {
        body: {
          name: displayName,
          email,
          phone: input.phone.trim(),
          division: input.division,
          title: input.title.trim(),
          password: input.password,
        },
      });
      if (fallback.error) {
        return {
          success: false,
          error: await edgeErrorMessage(
            fallback.error,
            'Could not create the teacher account. Please try again.',
          ),
        };
      }
      const payload = (fallback.data ?? {}) as {
        ok?: boolean;
        alreadyRegistered?: boolean;
        error?: string;
      };
      if (!payload.ok) {
        return {
          success: false,
          error: payload.error || 'Could not create the teacher account. Please try again.',
        };
      }
      return { success: true, alreadyRegistered: Boolean(payload.alreadyRegistered), emailSent: false };
    }
    return { success: false, error: authErrorMessage(error.message) };
  }
  if (!data.user) {
    return { success: false, error: 'Could not create the account. Please try again.' };
  }

  // With email-enumeration protection enabled, Supabase returns a masked user
  // with no identities when the email already belongs to an account.
  const alreadyRegistered = Array.isArray(data.user.identities) && data.user.identities.length === 0;
  return { success: true, alreadyRegistered, emailSent: true };
}

/** Confirm the teacher's email with the token sent to their inbox (or supplied by the school admin). */
export async function verifyTeacherToken(
  email: string,
  token: string,
): Promise<{ success: boolean; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Account verification is unavailable while the portal is offline.' };
  }
  const cleanToken = token.replace(/\s+/g, '');
  if (!/^\d{6,10}$/.test(cleanToken)) {
    return { success: false, error: 'Enter the numeric verification token from your email.' };
  }
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, error: 'Enter the email address you registered with.' };
  }

  const { data, error } = await supabase.auth.verifyOtp({
    email: cleanEmail,
    token: cleanToken,
    type: 'signup',
  });
  if (error || !data.session) {
    return { success: false, error: authErrorMessage(error?.message) };
  }

  // The token confirms the account; sign out so the teacher signs in cleanly
  // with the password they chose during registration.
  await supabase.auth.signOut();
  return { success: true };
}

export async function resendTeacherVerification(email: string): Promise<{ success: boolean; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Verification emails are unavailable while the portal is offline.' };
  }
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, error: 'Enter your email address first.' };
  }
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/portal/login?verified=1` : undefined;
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: cleanEmail,
    options: { emailRedirectTo: redirectTo },
  });
  if (error) return { success: false, error: authErrorMessage(error.message) };
  return { success: true };
}

async function edgeErrorMessage(error: unknown, fallback: string): Promise<string> {
  const context = (error as { context?: Response } | null)?.context;
  if (context && typeof context.clone === 'function') {
    try {
      const body = (await context.clone().json()) as { error?: string };
      if (body?.error) return String(body.error);
    } catch {
      // The response was not JSON; fall through to the generic message.
    }
  }
  const message = (error as { message?: string } | null)?.message;
  if (message && !/non-2xx|edge function/i.test(message)) return message;
  return fallback;
}

async function callTeacherAdmin<T>(body: Record<string, unknown>, fallback: string): Promise<T> {
  if (!supabase) throw new Error('Teacher administration is unavailable while the portal is offline.');
  const { data, error } = await supabase.functions.invoke('teacher-admin', { body });
  if (error) throw new Error(await edgeErrorMessage(error, fallback));
  const payload = (data ?? {}) as { error?: string } & T;
  if (payload.error) throw new Error(payload.error);
  return payload;
}

/** Admin-only: pending self-registered teachers awaiting email verification. */
export async function listPendingTeacherRegistrations(): Promise<PendingTeacherRegistration[]> {
  const data = await callTeacherAdmin<{ registrations?: PendingTeacherRegistration[] }>(
    { action: 'list' },
    'Could not load pending teacher registrations.',
  );
  return data.registrations ?? [];
}

/** Admin-only: generate a fresh verification token to hand to a pending teacher. */
export async function issueTeacherVerificationToken(email: string): Promise<IssuedTeacherToken> {
  const data = await callTeacherAdmin<IssuedTeacherToken>(
    { action: 'issue_token', email },
    'Could not generate a verification token for this teacher.',
  );
  if (!data.token) throw new Error('The server did not return a verification token.');
  return data;
}

/** Admin-only: remove a duplicate or spam pending teacher registration. */
export async function removePendingTeacherRegistration(email: string): Promise<void> {
  await callTeacherAdmin<{ ok?: boolean }>(
    { action: 'delete', email },
    'Could not remove this pending registration.',
  );
}

/** Admin-only: delete a person's Supabase auth user and profile. */
export async function deletePortalPerson(person: { id: string; email: string }): Promise<void> {
  await callTeacherAdmin<{ ok?: boolean }>(
    { action: 'delete_person', id: person.id, email: person.email },
    'Could not remove this account from the server.',
  );
}

/** Admin-only: create a real login account for a person added in the portal. */
export async function createPortalPerson(
  person: {
    id: string;
    email: string;
    name: string;
    role: string;
    division: string;
    title?: string;
    salutation?: string;
    phone?: string;
    password?: string;
    linked_student_ids?: string[];
  },
): Promise<void> {
  await callTeacherAdmin<{ ok?: boolean }>(
    { action: 'create_person', ...person },
    'Could not create this sign-in account on the server.',
  );
}

/** Admin-only: update a person's role, division, details or sign-in password. */
export async function updatePortalPerson(
  person: {
    id: string;
    email: string;
    name?: string;
    role?: string;
    division?: string;
    title?: string;
    salutation?: string;
    phone?: string;
    password?: string;
  },
): Promise<void> {
  await callTeacherAdmin<{ ok?: boolean }>(
    { action: 'update_person', ...person },
    'Could not save this person to the server.',
  );
}
