// Supabase Edge Function: teacher registration and portal person administration.
//
// School administrators use this from the People Management page to list
// self-registered teachers whose email is not verified yet, generate a
// verification token they can hand to the teacher (when email delivery is not
// available), remove duplicate/spam pending registrations, and permanently
// remove a person's login account (auth user + profile) along with the portal
// record.
//
// Every action verifies the caller's Supabase session and profile role. The
// service-role key never leaves the server.
//
// Deploy:  npx supabase functions deploy teacher-admin --project-ref <ref>
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'ADMIN_PRIMARY', 'ADMIN_SECONDARY', 'SOFTWARE_OWNER']);
const PROTECTED_ROLES = new Set(['SOFTWARE_OWNER', 'SUPER_ADMIN']);
const ASSIGNABLE_ROLES = new Set([
  'ADMIN', 'ADMIN_PRIMARY', 'ADMIN_SECONDARY', 'REGISTRAR',
  'ACCOUNTANT', 'LIBRARIAN', 'TEACHER', 'PARENT', 'STUDENT',
]);
const VALID_DIVISIONS = new Set(['NURSERY_PRIMARY', 'HIGH_SCHOOL', 'ALL']);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Actor = {
  id: string;
  role: string;
  division: string;
};

type PendingProfile = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  division: string | null;
  title: string | null;
  role: string;
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function env(name: string): string {
  return (Deno.env.get(name) ?? '').trim();
}

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = String((error as { message?: unknown }).message ?? '').trim();
    if (message) return message;
  }
  return fallback;
}

function canManageDivision(actor: Actor, targetDivision: string | null | undefined): boolean {
  if (actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN') return true;
  const normalized = targetDivision && VALID_DIVISIONS.has(targetDivision) ? targetDivision : 'ALL';
  return normalized === actor.division;
}

function isPendingTeacher(authUser: {
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown> | null;
}): boolean {
  if (authUser.email_confirmed_at) return false;
  const meta = authUser.user_metadata ?? {};
  return String(meta.requested_role ?? '').toLowerCase() === 'teacher';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  const supabaseUrl = env('SUPABASE_URL');
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey = env('SUPABASE_ANON_KEY') || serviceKey;
  if (!supabaseUrl || !serviceKey) {
    return json({ error: 'Teacher administration is not configured on the server.' }, 500);
  }

  const authorization = req.headers.get('Authorization') ?? '';
  const token = /^bearer\s+/i.test(authorization)
    ? authorization.replace(/^bearer\s+/i, '').trim()
    : '';
  if (!token) return json({ error: 'Sign in again to manage teacher registrations.' }, 401);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData.user) {
      return json({ error: 'Your session has expired. Sign in again.' }, 401);
    }

    const { data: actorRow, error: actorError } = await admin
      .from('profiles')
      .select('id, role, division')
      .eq('id', userData.user.id)
      .maybeSingle();
    if (actorError) throw actorError;
    if (!actorRow || !ADMIN_ROLES.has(String(actorRow.role))) {
      return json({ error: 'Only a school administrator can manage teacher registrations.' }, 403);
    }
    const actor: Actor = {
      id: String(actorRow.id),
      role: String(actorRow.role),
      division: String(actorRow.division ?? 'ALL'),
    };
    const actorEmail = String(userData.user.email ?? '').trim().toLowerCase();

    const body = (await req.json().catch(() => ({}))) as {
      action?: string;
      id?: string;
      email?: string;
      name?: string;
      role?: string;
      division?: string;
      title?: string;
      salutation?: string;
      phone?: string;
      password?: string;
      linked_student_ids?: string[];
    };
    const action = String(body.action ?? '').trim().toLowerCase();

    if (action === 'list') {
      const authPending = new Map<
        string,
        { id: string; email: string; created_at: string; user_metadata: Record<string, unknown> }
      >();
      for (let page = 1; page <= 50; page += 1) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
        if (error) throw error;
        const users = data.users ?? [];
        for (const user of users) {
          if (isPendingTeacher(user)) {
            authPending.set(user.id, {
              id: user.id,
              email: user.email ?? '',
              created_at: user.created_at ?? '',
              user_metadata: (user.user_metadata ?? {}) as Record<string, unknown>,
            });
          }
        }
        if (users.length < 200) break;
      }

      if (authPending.size === 0) return json({ registrations: [] });

      const ids = [...authPending.keys()];
      const { data: profiles, error: profileError } = await admin
        .from('profiles')
        .select('id, email, name, phone, division, title, role')
        .in('id', ids)
        .eq('role', 'APPLICANT');
      if (profileError) throw profileError;

      const registrations = ((profiles ?? []) as PendingProfile[])
        .filter((profile) => canManageDivision(actor, profile.division))
        .map((profile) => {
          const pending = authPending.get(profile.id);
          const meta = pending?.user_metadata ?? {};
          const division = profile.division && VALID_DIVISIONS.has(profile.division)
            ? profile.division
            : 'ALL';
          return {
            id: profile.id,
            email: profile.email || pending?.email || '',
            name: profile.name || String(meta.name ?? ''),
            phone: profile.phone || String(meta.phone ?? ''),
            division,
            title: profile.title || String(meta.title ?? ''),
            createdAt: pending?.created_at || new Date().toISOString(),
          };
        })
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

      return json({ registrations });
    }

    if (action === 'delete_person') {
      const id = String(body.id ?? '').trim();
      const email = String(body.email ?? '').trim().toLowerCase();
      if (!id && !email) {
        return json({ error: 'Select a person to remove.' }, 400);
      }
      if (email && email === actorEmail) {
        return json({ error: 'You cannot remove your own account.' }, 403);
      }

      // Resolve the matching profile first (covers legacy portal ids and
      // provisioned accounts whose auth id is a UUID).
      type Candidate = {
        id: string;
        legacy_id: string | null;
        email: string | null;
        role: string | null;
        division: string | null;
      };
      const byId = new Map<string, Candidate>();
      const addRows = (rows: Candidate[] | null) => {
        for (const row of rows ?? []) byId.set(row.id, row);
      };

      if (UUID_RE.test(id)) {
        const { data, error } = await admin
          .from('profiles')
          .select('id, legacy_id, email, role, division')
          .or(`id.eq.${id},legacy_id.eq.${id}`)
          .limit(10);
        if (error) throw error;
        addRows(data as Candidate[] | null);
      } else if (id) {
        const { data, error } = await admin
          .from('profiles')
          .select('id, legacy_id, email, role, division')
          .eq('legacy_id', id)
          .limit(10);
        if (error) throw error;
        addRows(data as Candidate[] | null);
      }
      if (email) {
        const { data, error } = await admin
          .from('profiles')
          .select('id, legacy_id, email, role, division')
          .ilike('email', email)
          .limit(10);
        if (error) throw error;
        addRows(data as Candidate[] | null);
      }
      const candidates = [...byId.values()];

      for (const candidate of candidates) {
        if (candidate.id === actor.id) {
          return json({ error: 'You cannot remove your own account.' }, 403);
        }
        if (PROTECTED_ROLES.has(String(candidate.role ?? ''))) {
          return json({ error: 'Protected administrator and software owner accounts cannot be removed here.' }, 403);
        }
        if (!canManageDivision(actor, candidate.division)) {
          return json({ error: 'That person belongs to another school division.' }, 403);
        }
      }

      // Fall back to an auth user lookup by email when no profile row exists.
      const authIds = new Set<string>();
      for (const candidate of candidates) authIds.add(candidate.id);
      if (candidates.length === 0 && email) {
        for (let page = 1; page <= 50; page += 1) {
          const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
          if (error) throw error;
          const users = data.users ?? [];
          for (const user of users) {
            if (String(user.email ?? '').trim().toLowerCase() === email) {
              if (user.id === actor.id) {
                return json({ error: 'You cannot remove your own account.' }, 403);
              }
              authIds.add(user.id);
            }
          }
          if (users.length < 200) break;
        }
      }
      if (UUID_RE.test(id)) authIds.add(id);

      let deletedAuthUser = false;
      for (const authId of authIds) {
        const { error } = await admin.auth.admin.deleteUser(authId);
        if (error && !/user not found|not found/i.test(error.message)) throw error;
        deletedAuthUser = true;
      }

      // Profiles cascade on auth user deletion; clean up any orphan rows too.
      let deletedProfile = false;
      if (candidates.length) {
        const { error } = await admin.from('profiles').delete().in(
          'id',
          candidates.map((candidate) => candidate.id),
        );
        if (error) throw error;
        deletedProfile = true;
      }

      return json({ ok: true, deletedAuthUser, deletedProfile });
    }

    if (action === 'create_person') {
      const id = String(body.id ?? '').trim();
      const email = String(body.email ?? '').trim().toLowerCase();
      const name = String(body.name ?? '').trim();
      const role = String(body.role ?? 'TEACHER').trim().toUpperCase();
      const division = String(body.division ?? 'ALL').trim().toUpperCase();
      const phone = String(body.phone ?? '').trim();
      const password = String(body.password ?? phone).trim();
      if (!id || !email || !name || !email.includes('@')) {
        return json({ error: 'Provide a name, id and valid email address.' }, 400);
      }
      if (!ASSIGNABLE_ROLES.has(role)) {
        return json({ error: 'That role cannot be assigned from the portal.' }, 400);
      }
      if (!VALID_DIVISIONS.has(division)) {
        return json({ error: 'Choose a valid school division.' }, 400);
      }
      if (password.length < 6) {
        return json({ error: 'The initial password (phone number) must be at least 6 characters long.' }, 400);
      }
      if (!canManageDivision(actor, division)) {
        return json({ error: 'That person belongs to another school division.' }, 403);
      }

      // Ensure the login is not already provisioned before creating it.
      for (let page = 1; page <= 50; page += 1) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
        if (error) throw error;
        const users = data.users ?? [];
        if (users.some((candidate) => String(candidate.email ?? '').trim().toLowerCase() === email)) {
          return json({ error: 'A login account with this email already exists.' }, 409);
        }
        if (users.length < 200) break;
      }

      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { portal_trusted: true },
        user_metadata: {
          name,
          role,
          division,
          title: String(body.title ?? '').trim() || undefined,
          salutation: String(body.salutation ?? '').trim() || undefined,
          phone: phone || undefined,
          legacy_id: id,
          username: email,
          must_change_password: false,
        },
      });
      if (createError) throw createError;
      if (!created.user) return json({ error: 'Could not create the login account.' }, 500);

      const { error: profileError } = await admin.from('profiles').upsert(
        {
          id: created.user.id,
          legacy_id: id,
          email,
          name,
          role,
          division,
          title: String(body.title ?? '').trim() || null,
          salutation: String(body.salutation ?? '').trim() || null,
          phone: phone || null,
          linked_student_ids: Array.isArray(body.linked_student_ids) ? body.linked_student_ids : [],
        },
        { onConflict: 'id' },
      );
      if (profileError) throw profileError;

      return json({ ok: true, id: created.user.id });
    }

    if (action === 'update_person') {
      const id = String(body.id ?? '').trim();
      const email = String(body.email ?? '').trim().toLowerCase();
      if (!id && !email) return json({ error: 'Select a person to update.' }, 400);

      const role = body.role === undefined ? undefined : String(body.role).trim().toUpperCase();
      if (role !== undefined && !ASSIGNABLE_ROLES.has(role)) {
        return json({ error: 'That role cannot be assigned from the portal.' }, 400);
      }
      const division = body.division === undefined ? undefined : String(body.division).trim().toUpperCase();
      if (division !== undefined && !VALID_DIVISIONS.has(division)) {
        return json({ error: 'Choose a valid school division.' }, 400);
      }
      const password = body.password === undefined ? '' : String(body.password).trim();
      if (body.password !== undefined && password.length < 6) {
        return json({ error: 'A new password must be at least 6 characters long.' }, 400);
      }

      type UpdateCandidate = {
        id: string;
        email: string | null;
        role: string | null;
        division: string | null;
      };
      const byId = new Map<string, UpdateCandidate>();
      const addRows = (rows: UpdateCandidate[] | null) => {
        for (const row of rows ?? []) byId.set(row.id, row);
      };
      if (UUID_RE.test(id)) {
        const { data, error } = await admin
          .from('profiles')
          .select('id, email, role, division')
          .or(`id.eq.${id},legacy_id.eq.${id}`)
          .limit(10);
        if (error) throw error;
        addRows(data as UpdateCandidate[] | null);
      } else if (id) {
        const { data, error } = await admin
          .from('profiles')
          .select('id, email, role, division')
          .eq('legacy_id', id)
          .limit(10);
        if (error) throw error;
        addRows(data as UpdateCandidate[] | null);
      }
      if (email) {
        const { data, error } = await admin
          .from('profiles')
          .select('id, email, role, division')
          .ilike('email', email)
          .limit(10);
        if (error) throw error;
        addRows(data as UpdateCandidate[] | null);
      }
      const candidates = [...byId.values()];
      if (candidates.length === 0) {
        return json({ error: 'No linked login account was found for this person.' }, 404);
      }
      for (const candidate of candidates) {
        if (candidate.id === actor.id) {
          return json({ error: 'Use your profile page to update your own account.' }, 403);
        }
        if (PROTECTED_ROLES.has(String(candidate.role ?? ''))) {
          return json({ error: 'Protected administrator and software owner accounts cannot be edited here.' }, 403);
        }
        if (!canManageDivision(actor, candidate.division)) {
          return json({ error: 'That person belongs to another school division.' }, 403);
        }
      }

      const profilePatch: Record<string, string | null> = {};
      if (body.name !== undefined) profilePatch.name = String(body.name).trim() || null;
      if (role !== undefined) profilePatch.role = role;
      if (division !== undefined) profilePatch.division = division;
      if (body.title !== undefined) profilePatch.title = String(body.title).trim() || null;
      if (body.salutation !== undefined) profilePatch.salutation = String(body.salutation).trim() || null;
      if (body.phone !== undefined) profilePatch.phone = String(body.phone).trim() || null;

      if (Object.keys(profilePatch).length) {
        const { error } = await admin
          .from('profiles')
          .update(profilePatch)
          .in('id', candidates.map((candidate) => candidate.id));
        if (error) throw error;
      }

      for (const candidate of candidates) {
        const { data: authData, error: authError } = await admin.auth.admin.getUserById(candidate.id);
        if (authError || !authData.user) continue;
        const nextMeta = {
          ...(authData.user.user_metadata ?? {}),
          ...(profilePatch.name ? { name: profilePatch.name } : {}),
          ...(role ? { role } : {}),
          ...(division ? { division } : {}),
          ...(body.title !== undefined ? { title: profilePatch.title ?? '' } : {}),
          ...(body.salutation !== undefined ? { salutation: profilePatch.salutation ?? '' } : {}),
          ...(body.phone !== undefined ? { phone: profilePatch.phone ?? '' } : {}),
          ...(body.email !== undefined ? { username: String(body.email).trim().toLowerCase() } : {}),
          ...(password ? { must_change_password: false } : {}),
        };
        const { error: updateError } = await admin.auth.admin.updateUserById(candidate.id, {
          ...(password ? { password } : {}),
          user_metadata: nextMeta,
        });
        if (updateError) throw updateError;
      }

      return json({ ok: true });
    }

    if (action === 'issue_token' || action === 'delete') {
      const email = String(body.email ?? '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return json({ error: 'Enter the pending teacher email address.' }, 400);
      }

      const { data: profileData, error: profileError } = await admin
        .from('profiles')
        .select('id, email, name, phone, division, title, role')
        .ilike('email', email)
        .maybeSingle();
      if (profileError) throw profileError;
      const profile = profileData as PendingProfile | null;
      if (!profile || profile.role !== 'APPLICANT') {
        return json({ error: 'No pending teacher registration was found for that email.' }, 404);
      }
      if (!canManageDivision(actor, profile.division)) {
        return json({ error: 'That pending teacher belongs to another school division.' }, 403);
      }

      const { data: targetData, error: targetError } = await admin.auth.admin.getUserById(profile.id);
      if (targetError) throw targetError;
      const target = targetData.user;
      if (!target) {
        return json({ error: 'No pending teacher registration was found for that email.' }, 404);
      }
      if (target.email_confirmed_at) {
        return json(
          { error: 'This teacher account is already verified. They can sign in now.' },
          409,
        );
      }
      if (!isPendingTeacher(target)) {
        return json({ error: 'That account is not a pending teacher registration.' }, 409);
      }

      if (action === 'delete') {
        const { error: deleteError } = await admin.auth.admin.deleteUser(profile.id);
        if (deleteError) throw deleteError;
        return json({ ok: true });
      }

      // Ask GoTrue for a fresh signup confirmation OTP without sending email.
      const linkResponse = await fetch(`${supabaseUrl}/auth/v1/admin/generate_link`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type: 'signup', email: profile.email || email }),
      });
      const linkBody = (await linkResponse.json().catch(() => ({}))) as {
        email_otp?: string;
        msg?: string;
        message?: string;
        error_description?: string;
        error?: string;
      };
      if (!linkResponse.ok || !linkBody.email_otp) {
        const detail =
          linkBody.msg || linkBody.message || linkBody.error_description || linkBody.error || '';
        return json(
          {
            error:
              detail ||
              'Could not generate a verification token. Ask the teacher to request a new email token and try again.',
          },
          502,
        );
      }

      return json({
        email: profile.email || email,
        token: linkBody.email_otp,
        // GoTrue's default OTP lifetime; the UI does not hard-code a countdown.
        expiresInMinutes: 60,
      });
    }

    return json({ error: 'Unknown action.' }, 400);
  } catch (error) {
    console.error('[teacher-admin] request failed:', errorMessage(error, 'unknown error'));
    return json(
      { error: errorMessage(error, 'Could not complete the teacher administration request.') },
      500,
    );
  }
});
