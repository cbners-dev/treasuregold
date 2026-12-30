#!/usr/bin/env node
/**
 * Create the retained Treasure-Gold portal accounts if they do not exist yet.
 *
 * All King of Kings and development demo accounts have been removed from the
 * project and the production database. This script is intentionally
 * create-only: it never resets an existing account's password or role.
 *
 * Usage (PowerShell):
 *   $env:SUPABASE_URL="https://xxxx.supabase.co"
 *   $env:SUPABASE_SERVICE_ROLE_KEY="eyJ..."
 *   $env:ADMIN_INITIAL_PASSWORD="..."
 *   $env:OWNER_INITIAL_PASSWORD="..."
 *   node supabase/create-demo-users.mjs
 */
const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.');
  process.exit(1);
}

const accounts = [
  {
    email: 'treasuregoldkiddies001@gmail.com',
    passwordEnv: 'ADMIN_INITIAL_PASSWORD',
    legacy_id: 'usr-admin',
    name: 'Mrs. Toyin Ariyo',
    role: 'ADMIN',
    division: 'ALL',
    title: 'School Administrator',
    phone: '+234 8067803626',
    linked_student_ids: [],
  },
  {
    email: 'iamayobamise@gmail.com',
    passwordEnv: 'OWNER_INITIAL_PASSWORD',
    legacy_id: 'usr-mayowa',
    name: 'Ayo Bamise',
    role: 'SOFTWARE_OWNER',
    division: 'ALL',
    title: 'Platform Owner',
    phone: '+234 803 5233432',
    linked_student_ids: [],
  },
];

const adminHeaders = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  'Content-Type': 'application/json',
};

async function listUsers() {
  const users = [];
  for (let page = 1; page <= 20; page += 1) {
    const response = await fetch(`${url}/auth/v1/admin/users?page=${page}&per_page=200`, {
      headers: adminHeaders,
    });
    if (!response.ok) throw new Error(`list users failed (${response.status}): ${await response.text()}`);
    const body = await response.json();
    const batch = body.users ?? [];
    users.push(...batch);
    if (batch.length < 200) break;
  }
  return users;
}

async function createUser(account, password) {
  const { passwordEnv, ...metadata } = account;
  const response = await fetch(`${url}/auth/v1/admin/users`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      email: account.email,
      password,
      email_confirm: true,
      app_metadata: { portal_trusted: true },
      user_metadata: { ...metadata, username: account.email, must_change_password: false },
    }),
  });
  if (!response.ok) throw new Error(`create ${account.email} failed (${response.status}): ${await response.text()}`);
  return response.json();
}

const existing = await listUsers();
const byEmail = new Map(existing.map((user) => [user.email?.toLowerCase(), user]));

let created = 0;
let skipped = 0;

for (const account of accounts) {
  if (byEmail.has(account.email.toLowerCase())) {
    skipped += 1;
    console.log(`kept existing ${account.email} (password and role untouched)`);
    continue;
  }
  const password = process.env[account.passwordEnv];
  if (!password) throw new Error(`${account.passwordEnv} must be set to create ${account.email}`);
  const user = await createUser(account, password);
  created += 1;
  console.log(`created ${user.email} -> ${account.role}`);
}

console.log(`\nDone. ${created} created, ${skipped} existing accounts left untouched.`);
