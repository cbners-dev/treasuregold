import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/portal/lib/supabase';
import { compactLoginName, loginEmailFor } from '@/portal/lib/loginIdentity';
import { bootstrapData, resetDataToSeed, setSyncMode } from '@/portal/lib/dataSync';
import { bootstrapPlatform, disablePlatformSync } from '@/portal/lib/platformSync';
import { bootstrapEntitlements, resetEntitlements } from '@/portal/lib/entitlementSync';

export type Role =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'ADMIN_PRIMARY'
  | 'ADMIN_SECONDARY'
  | 'SOFTWARE_OWNER'
  | 'REGISTRAR'
  | 'TEACHER'
  | 'STUDENT'
  | 'PARENT'
  | 'ACCOUNTANT'
  | 'LIBRARIAN'
  | 'APPLICANT';

export type Division = 'NURSERY_PRIMARY' | 'HIGH_SCHOOL' | 'ALL';

export interface PortalUser {
  id: string;
  /** Original portal/demo id; teacher class assignments are stored under it. */
  legacyId?: string;
  name: string;
  email: string;
  role: Role;
  roleLabel: string;
  division: Division;
  phone?: string;
  /** Formal title/salutation used when addressing the person, e.g. "Mrs.". */
  salutation?: string;
  title?: string;
  avatarUrl?: string;
  signatureUrl?: string;
  linkedStudentIds?: string[];
  /** School-issued login name (admission number for pupils, username for parents). */
  username?: string;
  /** True while the account still uses a school-issued temporary password. */
  mustChangePassword?: boolean;
}

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'School Owner',
  ADMIN: 'School Administrator',
  ADMIN_PRIMARY: 'Primary School Admin',
  ADMIN_SECONDARY: 'Secondary School Admin',
  SOFTWARE_OWNER: 'Software Owner',
  REGISTRAR: 'Registrar',
  TEACHER: 'Teacher',
  STUDENT: 'Student',
  PARENT: 'Parent / Guardian',
  ACCOUNTANT: 'Accountant',
  LIBRARIAN: 'Librarian',
  APPLICANT: 'Applicant',
};

export const DIVISION_LABELS: Record<Division, string> = {
  NURSERY_PRIMARY: 'Tresure-Gold Kiddies Academy',
  HIGH_SCHOOL: 'Tresure-Gold Academy',
  ALL: 'All Divisions',
};

/** Offline fallback accounts for the retained school administrator and
 *  software owner. All development demo accounts have been removed from the
 *  project and the production database. */
export interface DemoAccount {
  email: string;
  password: string;
  user: PortalUser;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    email: 'treasuregoldkiddies001@gmail.com',
    password: 'MrsAriyo1$',
    user: {
      id: 'usr-admin',
      name: 'Mrs. Toyin Ariyo',
      email: 'treasuregoldkiddies001@gmail.com',
      role: 'ADMIN',
      roleLabel: ROLE_LABELS.ADMIN,
      division: 'ALL',
      title: 'School Administrator',
      phone: '+234 8067803626',
    },
  },
  {
    email: 'iamayobamise@gmail.com',
    password: 'MrBamiseAdmin1$',
    user: {
      id: 'usr-mayowa',
      name: 'Ayo Bamise',
      email: 'iamayobamise@gmail.com',
      role: 'SOFTWARE_OWNER',
      roleLabel: ROLE_LABELS.SOFTWARE_OWNER,
      division: 'ALL',
      title: 'Platform Owner',
      phone: '+234 803 5233432',
    },
  },
];

interface AuthState {
  user: PortalUser | null;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (updates: Partial<PortalUser>) => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
}

const STORAGE_KEY = 'tga:portal-auth-v1';

type ProfileRow = {
  id: string;
  legacy_id: string;
  email: string;
  name: string;
  role: Role;
  division: Division;
  title: string | null;
  salutation: string | null;
  phone: string | null;
  avatar_url: string | null;
  signature_url: string | null;
  linked_student_ids: string[] | null;
};

function profileToUser(row: ProfileRow): PortalUser {
  return {
    id: row.id,
    legacyId: row.legacy_id,
    name: row.name,
    email: row.email,
    role: row.role,
    roleLabel: ROLE_LABELS[row.role] ?? 'Portal User',
    division: row.division,
    phone: row.phone ?? undefined,
    salutation: row.salutation ?? undefined,
    title: row.title ?? undefined,
    avatarUrl: row.avatar_url ?? undefined,
    signatureUrl: row.signature_url ?? undefined,
    linkedStudentIds: row.linked_student_ids ?? [],
  };
}

/** Build a usable portal user from Supabase auth metadata when the profiles
 *  row is not readable yet (e.g. right after account creation). */
function userFromAuthUser(authUser: User): PortalUser | null {
  const meta = (authUser.user_metadata ?? {}) as Partial<PortalUser> & {
    role?: Role;
    avatarUrl?: string;
    signatureUrl?: string;
    legacy_id?: string;
    username?: string;
    must_change_password?: boolean;
  };
  if (!meta.role || !authUser.email) return null;
  return {
    id: authUser.id,
    legacyId: meta.legacyId ?? meta.legacy_id,
    name: meta.name ?? authUser.email.split('@')[0],
    email: authUser.email,
    role: meta.role,
    roleLabel: ROLE_LABELS[meta.role] ?? 'Portal User',
    division: meta.division ?? 'ALL',
    salutation: meta.salutation,
    title: meta.title,
    avatarUrl: meta.avatarUrl,
    signatureUrl: meta.signatureUrl,
    phone: meta.phone,
    linkedStudentIds: meta.linkedStudentIds ?? [],
    username:
      meta.role === 'PARENT'
        ? meta.username?.replace(/-P$/i, '')
        : meta.username,
    mustChangePassword: meta.must_change_password === true || meta.mustChangePassword === true,
  };
}

/** Attach auth-only account flags (username, temporary-password state) to a
 *  profile. These live in Supabase user metadata rather than the profile row. */
function withAuthMetadata(user: PortalUser, authUser: User): PortalUser {
  const meta = (authUser.user_metadata ?? {}) as {
    username?: string;
    must_change_password?: boolean;
    mustChangePassword?: boolean;
  };
  const username = meta.username ?? user.username;
  return {
    ...user,
    username: user.role === 'PARENT' ? username?.replace(/-P$/i, '') : username,
    mustChangePassword: meta.must_change_password === true || meta.mustChangePassword === true,
  };
}

async function fetchProfile(userId: string): Promise<PortalUser | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) {
    console.warn('[auth] could not load profile:', error.message);
    return null;
  }
  return data ? profileToUser(data as ProfileRow) : null;
}

function errorMessage(error: { message?: string } | null): string {
  const message = error?.message ?? '';
  if (/invalid login credentials/i.test(message)) {
    return 'Incorrect email, admission number/username, or password.';
  }
  if (/email not confirmed/i.test(message)) {
    return 'This account has not been confirmed yet. Please contact the school administrator.';
  }
  return message || 'Unable to sign in. Please try again.';
}

/** Network/offline failures fall back to the local demo dataset. Real credential
 *  errors never do, so the Supabase project remains the source of truth. */
function isOffline(error: { message?: string; status?: number } | null): boolean {
  if (!error) return false;
  const message = error.message ?? '';
  if (/failed to fetch|network|timeout|load failed|fetch/i.test(message)) return true;
  return error.status === 0 || error.status === undefined;
}

function startSync(userId: string) {
  setSyncMode('auth');
  void bootstrapData(userId);
  // Platform tables are owner-only; this resolves to a no-op for every other
  // role and for offline/demo sign-ins.
  void bootstrapPlatform();
  // Resolve the school's plan + feature overrides for portal gating.
  void bootstrapEntitlements();
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      login: async (identifier, password) => {
        const email = loginEmailFor(identifier);
        if (!email) {
          return { success: false, error: 'Enter your email, admission number or username.' };
        }
        const demo = DEMO_ACCOUNTS.find(
          (account) => account.email.toLowerCase() === email && account.password === password,
        );

        if (supabase) {
          let { data, error } = await supabase.auth.signInWithPassword({ email, password });
          const trimmed = identifier.trim();
          const isEmailIdentifier = trimmed.includes('@');
          const isLegacyParentUsername = !isEmailIdentifier && compactLoginName(trimmed).endsWith('-p');
          // Parents sign in with any of their children's admission numbers and
          // their phone number. The first attempt treats the admission number
          // as a pupil; if that fails, resolve the family's parent account
          // server-side (so a sibling's admission number also works).
          if (error && !isOffline(error) && !isEmailIdentifier && !isLegacyParentUsername) {
            let parentEmail = '';
            try {
              const resolved = await supabase.rpc('resolve_parent_login_email', {
                p_identifier: trimmed,
              });
              if (!resolved.error && typeof resolved.data === 'string') {
                parentEmail = resolved.data.trim().toLowerCase();
              }
            } catch {
              // Fall through to the deterministic legacy parent identity below.
            }
            if (!parentEmail) {
              const fallback = loginEmailFor(`${trimmed}-P`);
              if (fallback && fallback !== email) parentEmail = fallback;
            }
            if (parentEmail && parentEmail !== email) {
              const retry = await supabase.auth.signInWithPassword({
                email: parentEmail,
                password,
              });
              if (!retry.error) {
                data = retry.data;
                error = retry.error;
              }
            }
          }
          if (!error && data.user) {
            const baseUser = (await fetchProfile(data.user.id)) ?? userFromAuthUser(data.user) ?? demo?.user;
            if (baseUser) {
              const user = withAuthMetadata(baseUser, data.user);
              set({ user, isAuthenticated: true });
              startSync(user.id);
              return { success: true };
            }
          }
          // A real credential rejection must stay a rejection. Silently
          // falling back to the local demo account used to hide bad passwords
          // and send owners/staff into offline mode where their edits (such as
          // school Paystack keys) never reached Supabase.
          if (error && !isOffline(error)) {
            return { success: false, error: errorMessage(error) };
          }
          // Only a genuine network/offline failure may continue to demo mode.
          console.warn('[auth] Supabase unavailable, using offline demo mode:', error?.message);
        }

        if (demo) {
          set({ user: demo.user, isAuthenticated: true });
          setSyncMode('anon');
          disablePlatformSync();
          void bootstrapEntitlements();
          return { success: true };
        }

        return {
          success: false,
          error: 'Incorrect email, admission number/username, or password.',
        };
      },
      logout: () => {
        set({ user: null, isAuthenticated: false });
        setSyncMode('anon');
        disablePlatformSync();
        resetEntitlements();
        resetDataToSeed();
        if (supabase) void supabase.auth.signOut();
      },
      updateProfile: (updates) => {
        const current = get().user;
        if (!current) return;
        const next = { ...current, ...updates };
        set({ user: next });
        if (supabase) {
          void Promise.resolve(
            supabase
              .from('profiles')
              .update({ name: next.name, title: next.title ?? null, salutation: next.salutation ?? null, phone: next.phone ?? null, avatar_url: next.avatarUrl ?? null, signature_url: next.signatureUrl ?? null })
              .eq('id', next.id),
          ).then(({ error }) => {
            if (error) console.warn('[auth] profile update failed:', error.message);
          });
        }
      },
      changePassword: async (currentPassword, newPassword) => {
        const current = get().user;
        if (!current) {
          return { success: false, error: 'You are not signed in.' };
        }
        if (!supabase || !current.email) {
          return { success: false, error: 'Password changes are not available in offline demo mode.' };
        }
        if (newPassword.length < 8) {
          return { success: false, error: 'Your new password must be at least 8 characters long.' };
        }
        if (newPassword === currentPassword) {
          return { success: false, error: 'Choose a password that is different from your current password.' };
        }

        // Confirm the current password before replacing it, so an unattended
        // session cannot be used to silently take over the account. Use the
        // auth user's email rather than the profile row so accounts whose
        // profile email is stale can still change their password.
        const { data: authData } = await supabase.auth.getUser();
        const accountEmail = authData.user?.email ?? current.email;
        const { data: verifyData, error: verifyError } = await supabase.auth.signInWithPassword({
          email: accountEmail,
          password: currentPassword,
        });
        if (verifyError) {
          if (isOffline(verifyError)) {
            return { success: false, error: 'Could not reach the server. Check your connection and try again.' };
          }
          return { success: false, error: 'Your current password is incorrect.' };
        }

        const { error: updateError } = await supabase.auth.updateUser({
          password: newPassword,
          data: {
            ...(verifyData.user?.user_metadata ?? {}),
            must_change_password: false,
          },
        });
        if (updateError) {
          return { success: false, error: updateError.message || 'Could not change your password. Please try again.' };
        }

        set({ user: { ...current, mustChangePassword: false } });
        return { success: true };
      },
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    },
  ),
);

/**
 * Revalidate the persisted session against Supabase on page load. A valid
 * session restores the profile and hydrates the school data; a stale one is
 * cleared so the portal can never act on an expired login.
 */
let listenerAttached = false;

export async function bootstrapAuthSession(): Promise<void> {
  if (!supabase) return;

  if (!listenerAttached) {
    listenerAttached = true;
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        useAuthStore.setState({ user: null, isAuthenticated: false });
        setSyncMode('anon');
        resetEntitlements();
        resetDataToSeed();
      }
    });
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) {
    console.warn('[auth] session check failed:', error.message);
    return;
  }

  const sessionUser = data.session?.user;
  if (!sessionUser) {
    if (useAuthStore.getState().isAuthenticated) {
      useAuthStore.setState({ user: null, isAuthenticated: false });
    }
    setSyncMode('anon');
    disablePlatformSync();
    resetEntitlements();
    resetDataToSeed();
    return;
  }

  const baseUser = (await fetchProfile(sessionUser.id)) ?? userFromAuthUser(sessionUser);
  if (!baseUser) return;
  const user = withAuthMetadata(baseUser, sessionUser);
  useAuthStore.setState({ user, isAuthenticated: true });
  startSync(sessionUser.id);
}

export function roleHome(role: Role): string {
  switch (role) {
    case 'ACCOUNTANT':
      return '/portal/fees';
    case 'LIBRARIAN':
      return '/portal/library';
    case 'REGISTRAR':
      return '/portal/admissions';
    case 'TEACHER':
      return '/portal/students';
    case 'PARENT':
    case 'STUDENT':
      return '/portal/results';
    default:
      return '/portal';
  }
}
