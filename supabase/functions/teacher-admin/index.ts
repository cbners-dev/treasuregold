// Supabase Edge Function: teacher registration administration.
//
// School administrators use this from the People Management page to list
// self-registered teachers whose email is not verified yet, generate a
// verification token they can hand to the teacher (when email delivery is not
// available), and remove duplicate/spam pending registrations.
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

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'ADMIN_PRIMARY', 'ADMIN_SECONDARY']);
const VALID_DIVISIONS = new Set(['NURSERY_PRIMARY', 'HIGH_SCHOOL', 'ALL']);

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

    const body = (await req.json().catch(() => ({}))) as { action?: string; email?: string };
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
