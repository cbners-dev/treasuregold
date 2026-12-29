// Supabase Edge Function: public teacher self-registration.
//
// Supabase's built-in email sender allows only a couple of messages per hour
// until a custom SMTP provider is configured. The browser attempts the normal
// `auth.signUp` flow first (which sends the confirmation email); if GoTrue
// rejects it with an email rate-limit error, the portal calls this function to
// create the same unconfirmed APPLICANT account without sending mail. The
// teacher can then resend the email later or ask a school administrator for a
// verification token. The database trigger promotes APPLICANT -> TEACHER only
// after the email is actually confirmed.
//
// This function never accepts a role from the browser and never sets
// app_metadata.portal_trusted.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const DIVISIONS = new Set(['NURSERY_PRIMARY', 'HIGH_SCHOOL']);

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function env(name: string): string {
  return (Deno.env.get(name) ?? '').trim();
}

function cleanText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function errorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = String((error as { message?: unknown }).message ?? '').trim();
    if (message) return message;
  }
  return fallback;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  const supabaseUrl = env('SUPABASE_URL');
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) {
    return json({ error: 'Teacher registration is not configured on the server.' }, 500);
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = cleanText(body.name, 120);
  const email = cleanText(body.email, 254).toLowerCase();
  const phone = cleanText(body.phone, 40);
  const title = cleanText(body.title, 120);
  const division = cleanText(body.division, 40).toUpperCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (name.length < 2) return json({ error: 'Enter your full name.' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Enter a valid email address.' }, 400);
  }
  if (phone.replace(/\D/g, '').length < 7) {
    return json({ error: 'Enter a valid phone number.' }, 400);
  }
  if (!DIVISIONS.has(division)) {
    return json({ error: 'Choose the school division you teach in.' }, 400);
  }
  if (password.length < 8) {
    return json({ error: 'Your password must be at least 8 characters long.' }, 400);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: existing, error: existingError } = await admin
      .from('profiles')
      .select('id, role')
      .eq('email', email)
      .maybeSingle();
    if (existingError) throw existingError;

    if (existing) {
      if (String(existing.role ?? '') === 'APPLICANT') {
        const { data: target } = await admin.auth.admin.getUserById(String(existing.id));
        if (target?.user && !target.user.email_confirmed_at) {
          return json({ ok: true, email, alreadyRegistered: true });
        }
      }
      return json(
        {
          error:
            'An account with this email already exists. Sign in, or use "Verify teacher account" if you have not verified it yet.',
        },
        409,
      );
    }

    const { error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: false,
      user_metadata: {
        name,
        phone,
        division,
        title,
        requested_role: 'TEACHER',
      },
    });
    if (createError) {
      const message = createError.message ?? '';
      if (/already|exists|registered|duplicate/i.test(message)) {
        return json(
          {
            error:
              'An account with this email already exists. Sign in, or use "Verify teacher account" if you have not verified it yet.',
          },
          409,
        );
      }
      throw createError;
    }

    return json({ ok: true, email, alreadyRegistered: false });
  } catch (error) {
    console.error('[teacher-register] request failed:', errorMessage(error, 'unknown error'));
    return json(
      { error: 'Could not create the teacher account. Please try again or contact the school.' },
      500,
    );
  }
});
