#!/usr/bin/env node
/**
 * Verify that the retained offline fallback accounts can sign in.
 *
 * The email list mirrors `DEMO_ACCOUNTS` in
 * `src/portal/store/useAuthStore.ts`. Set PORTAL_ADMIN_PASSWORD and
 * PORTAL_OWNER_PASSWORD (or edit locally) before running.
 */
import { createClient } from '@supabase/supabase-js';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const env = {};
for (const file of ['.env.local', '.env']) {
  try {
    const content = await readFile(join(root, file), 'utf8');
    for (const line of content.split('\n')) {
      const match = line.match(/^([A-Za-z_]+)=(.*?)\r?$/);
      if (match) env[match[1]] = match[2].trim();
    }
  } catch {}
}

const url = env.NEXT_PUBLIC_SUPABASE_URL ?? env.VITE_SUPABASE_URL;
const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? env.VITE_SUPABASE_ANON_KEY;

if (!url || !anon) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local first.');
  process.exit(1);
}

const emails = ['admin@treasuregold.edu.ng', 'iamayobamise@gmail.com'];

const passwords = {
  'admin@treasuregold.edu.ng': process.env.PORTAL_ADMIN_PASSWORD ?? 'tga1234',
  'iamayobamise@gmail.com': process.env.PORTAL_OWNER_PASSWORD ?? 'MrBamiseAdmin1$',
};

const client = () =>
  createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });

let failed = 0;
for (const email of emails) {
  const supabase = client();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: passwords[email] ?? 'tga1234',
  });
  if (error || !data.session) {
    failed += 1;
    console.log(`FAIL ${email} -> ${error?.message ?? 'no session'}`);
    continue;
  }
  const { data: profile, error: pErr } = await supabase
    .from('profiles')
    .select('role, division')
    .eq('id', data.user.id)
    .maybeSingle();
  console.log(
    `PASS ${email} -> ${pErr ? 'profile not visible' : `${profile?.role}/${profile?.division}`}`,
  );
  await supabase.auth.signOut();
}

console.log(`\n${emails.length - failed}/${emails.length} retained accounts signed in.`);
process.exit(failed === 0 ? 0 : 1);
