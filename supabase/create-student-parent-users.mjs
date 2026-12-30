#!/usr/bin/env node
/**
 * Create/repair Supabase Auth accounts for Treasure-Gold students and parents.
 *
 * - Students sign in with their admission number (e.g. TGKA/2026/001) and
 *   `Treasure<serial>` (e.g. `Treasure104` for TGKA/2026/104). They may
 *   change their password later from their profile page or at the school
 *   admin office, so they are not forced to change it on first sign-in.
 * - Parents sign in with any linked child's admission number (e.g.
 *   TGKA/2026/001) and the phone number on file. Their Auth account is keyed
 *   to the first child's admission number (e.g. TGKA/2026/001-P) and is shown
 *   as "Mr. & Mrs. <Surname>"; resolve_parent_login_email() maps siblings to
 *   that account.
 * - Supabase Auth requires an email for every account, so each username maps
 *   to a deterministic internal address. These addresses are not mailboxes.
 * - New student accounts use `Treasure<serial>`. New parent accounts use the
 *   family's valid phone number as their password (or PORTAL_DEFAULT_PASSWORD
 *   plus `must_change_password` when no valid phone is on file). Re-running
 *   this script never resets an existing account's password.
 *
 * Uses the service-role key, so run it locally/on a trusted machine only.
 *
 * Usage (PowerShell):
 *   node --env-file=.env.local supabase/create-student-parent-users.mjs --dry-run
 *   node --env-file=.env.local supabase/create-student-parent-users.mjs
 *
 * Optional environment variables:
 *   EXPECTED_SUPABASE_PROJECT_REF  Refuse to run against any other project.
 *   PORTAL_DEFAULT_PASSWORD        Temporary password for newly created parent accounts.
 */
import { createClient } from '@supabase/supabase-js';

const DRY_RUN = process.argv.includes('--dry-run');
const url = (process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
const defaultPassword = process.env.PORTAL_DEFAULT_PASSWORD ?? 'TreasureGold1$';

if (!url || !serviceKey) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY first.');
  process.exit(1);
}

const projectRef = new URL(url).hostname.split('.')[0];
const expectedRef = process.env.EXPECTED_SUPABASE_PROJECT_REF;
if (expectedRef && projectRef !== expectedRef) {
  console.error(`Refusing to run: URL belongs to ${projectRef}, expected ${expectedRef}.`);
  process.exit(1);
}

const STUDENT_LOGIN_DOMAIN = 'students.treasuregold.edu.ng';
const PARENT_LOGIN_DOMAIN = 'parents.treasuregold.edu.ng';

function compactLoginName(value) {
  return String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

function internalEmail(username, role) {
  const compact = compactLoginName(username);
  if (!compact) throw new Error(`Cannot build login identity for empty username (${role}).`);
  return `${compact}@${role === 'PARENT' ? PARENT_LOGIN_DOMAIN : STUDENT_LOGIN_DOMAIN}`;
}

function studentPassword(admissionNo) {
  const serial = String(admissionNo ?? '').match(/(\d{3})$/)?.[1];
  if (!serial) throw new Error(`Cannot derive student password from admission number ${admissionNo}.`);
  return `Treasure${serial}`;
}

function admissionSort(a, b) {
  return String(a).localeCompare(String(b), 'en', { numeric: true, sensitivity: 'base' });
}

function normaliseSurnameKey(value) {
  return String(value ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '');
}

function displaySurname(value) {
  const text = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (!text) return '';
  if (text === text.toUpperCase() || text === text.toLowerCase()) {
    return text.toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, prefix, letter) => prefix + letter.toUpperCase());
  }
  return text;
}

function normalisePhoneChunk(chunk) {
  let digits = chunk.replace(/[^\d+]/g, '');
  if (digits.startsWith('+234')) digits = `0${digits.slice(4)}`;
  else if (digits.startsWith('234') && digits.length === 13) digits = `0${digits.slice(3)}`;
  return /^0[789][01]\d{8}$/.test(digits) ? digits : '';
}

/** Return the first valid Nigerian mobile number in a guardian phone field.
 *  Some imported records contain several numbers or placeholders like "090";
 *  invalid values are treated as missing rather than used to merge families. */
function firstValidPhone(value) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  for (const chunk of text.split(/[,;/|\n\r]+/).map((part) => part.trim()).filter(Boolean)) {
    const direct = normalisePhoneChunk(chunk);
    if (direct) return direct;
    for (const part of chunk.split(/[\s-]+/).filter(Boolean)) {
      const candidate = normalisePhoneChunk(part);
      if (candidate) return candidate;
    }
  }
  return '';
}

function cleanNamePart(value) {
  return String(value ?? '').trim().replace(/,$/, '');
}

function studentFullName(data) {
  return [data.firstName, data.middleName, data.surname].map(cleanNamePart).filter(Boolean).join(' ');
}

function accountForStudent(row) {
  const data = row.data ?? {};
  const admissionNo = String(data.admissionNo ?? '').trim();
  if (!admissionNo) throw new Error(`Student ${row.record_id} has no admission number.`);
  const username = admissionNo;
  const email = internalEmail(username, 'STUDENT');
  const role = 'STUDENT';
  const name = studentFullName(data) || admissionNo;
  const division = row.division || data.division || 'ALL';
  const title = data.className ? `${data.className} Student` : 'Student';
  const linked = [row.record_id];
  const legacyId = `usr-student-${row.record_id}`;
  const metadata = {
    username,
    legacy_id: legacyId,
    name,
    role,
    division,
    title,
    phone: null,
    linked_student_ids: linked,
    linkedStudentIds: linked,
    must_change_password: false,
  };
  return {
    email,
    username,
    password: studentPassword(admissionNo),
    role,
    legacy_id: legacyId,
    name,
    title,
    salutation: null,
    division,
    phone: null,
    linked_student_ids: linked,
    metadata,
    studentIds: linked,
  };
}

function buildParentAccounts(students) {
  const families = new Map();

  for (const row of students) {
    const data = row.data ?? {};
    const validPhone = firstValidPhone(data.guardianPhone);
    const surnameKey = normaliseSurnameKey(data.surname);
    // Siblings with the same valid phone share one parent account. Records
    // without a usable phone only merge when they also share a surname; this
    // keeps unrelated families with common surnames apart.
    const key = validPhone
      ? `phone:${validPhone}`
      : `surname:${surnameKey || `student-${row.record_id}`}`;
    if (!families.has(key)) {
      families.set(key, { key, validPhone, students: [] });
    }
    families.get(key).students.push(row);
  }

  const accounts = [];
  for (const family of families.values()) {
    const children = [...family.students].sort((a, b) =>
      admissionSort(a.data?.admissionNo, b.data?.admissionNo),
    );
    const primary = children[0];
    const primaryData = primary.data ?? {};
    const primaryAdmission = String(primaryData.admissionNo ?? '').trim();
    const username = `${primaryAdmission}-P`;
    const email = internalEmail(username, 'PARENT');

    // Pick the surname most children in the family share (first/lowest
    // admission wins ties) so the parent name is sensible even when siblings
    // have slightly different surname spellings or a blended family.
    const surnameCounts = new Map();
    for (const child of children) {
      const raw = displaySurname(child.data?.surname);
      const key = normaliseSurnameKey(raw) || raw.toLowerCase();
      if (!key) continue;
      if (!surnameCounts.has(key)) surnameCounts.set(key, { raw, count: 0 });
      surnameCounts.get(key).count += 1;
    }
    let chosenSurname = null;
    for (const entry of surnameCounts.values()) {
      if (!chosenSurname || entry.count > chosenSurname.count) chosenSurname = entry;
    }
    const surname = chosenSurname?.raw || displaySurname(primaryData.surname) || 'Parent';
    const name = `Mr. & Mrs. ${surname}`;
    const linked = children.map((child) => child.record_id);
    const legacyId = `usr-parent-${primary.record_id}`;
    const role = 'PARENT';
    const salutation = 'Mr. & Mrs.';
    const title = 'Parent / Guardian';
    const division = 'ALL';
    const phone = family.validPhone || null;
    const metadata = {
      username,
      legacy_id: legacyId,
      name,
      role,
      division,
      title,
      salutation,
      phone,
      linked_student_ids: linked,
      linkedStudentIds: linked,
      // Parents with a valid phone sign in with that phone number and keep it
      // unless they change it from their profile. Families with no usable
      // phone fall back to the temporary password and must choose a new one.
      must_change_password: !family.validPhone,
    };

    accounts.push({
      email,
      username,
      password: family.validPhone || undefined,
      role,
      legacy_id: legacyId,
      name,
      title,
      salutation,
      division,
      phone,
      linked_student_ids: linked,
      metadata,
      studentIds: linked,
      familyKey: family.key,
    });
  }

  return accounts.sort((a, b) => admissionSort(a.username, b.username));
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function loadStudents() {
  const rows = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('documents')
      .select('record_id, division, data')
      .eq('collection', 'students')
      .order('record_id', { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) throw new Error(`loading students failed: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }
  return rows;
}

const NETWORK_ERROR = /fetch failed|network|timeout|timed out|econn|enotfound|socket|terminated|502|503|504|429/i;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Retry transient network failures (the Admin API occasionally drops a
 *  connection during bulk provisioning). Non-network errors pass straight
 *  through to the caller. */
async function retryNetwork(label, operation, attempts = 5) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const result = await operation();
      const message = result?.error?.message ?? '';
      if (!message || !NETWORK_ERROR.test(message)) return result;
      lastError = new Error(message);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (!NETWORK_ERROR.test(lastError.message)) throw lastError;
    }
    if (attempt < attempts) await sleep(500 * 2 ** (attempt - 1));
  }
  throw new Error(`${label} failed after ${attempts} attempts: ${lastError?.message ?? 'network error'}`);
}

async function listAllUsers() {
  const users = [];
  for (let page = 1; page <= 100; page += 1) {
    const { data, error } = await retryNetwork('listing auth users', () =>
      supabase.auth.admin.listUsers({ page, perPage: 200 }),
    );
    if (error) throw new Error(`listing auth users failed: ${error.message}`);
    const batch = data?.users ?? [];
    users.push(...batch);
    if (batch.length < 200 || (data?.lastPage && page >= data.lastPage)) break;
  }
  return users;
}

async function listAllProfiles() {
  const { data, error } = await retryNetwork('listing profiles', () =>
    supabase
      .from('profiles')
      .select('id, legacy_id, email, name, role, division, title, salutation, phone, linked_student_ids'),
  );
  if (error) throw new Error(`listing profiles failed: ${error.message}`);
  return data ?? [];
}

function sameJson(a, b) {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

function metadataMatches(current, desired) {
  // An existing boolean is respected either way: `false` means the person has
  // already chosen their own password and must never be forced back.
  if (typeof current?.must_change_password !== 'boolean') return false;
  return Object.entries(desired).every(
    ([key, value]) => key === 'must_change_password' || sameJson(current[key], value),
  );
}

function profileMatches(row, account) {
  if (!row) return false;
  return (
    row.legacy_id === account.legacy_id &&
    row.email === account.email &&
    row.name === account.name &&
    row.role === account.role &&
    row.division === account.division &&
    (row.title ?? null) === (account.title ?? null) &&
    (row.salutation ?? null) === (account.salutation ?? null) &&
    (row.phone ?? null) === (account.phone ?? null) &&
    sameJson(row.linked_student_ids ?? [], account.linked_student_ids ?? [])
  );
}

function profilePayload(account, userId) {
  return {
    id: userId,
    legacy_id: account.legacy_id,
    email: account.email,
    name: account.name,
    role: account.role,
    division: account.division,
    title: account.title ?? null,
    salutation: account.salutation ?? null,
    phone: account.phone ?? null,
    linked_student_ids: account.linked_student_ids,
  };
}

async function upsertProfile(account, userId) {
  const { error } = await retryNetwork(`profile ${account.email}`, () =>
    supabase.from('profiles').upsert(profilePayload(account, userId), { onConflict: 'id' }),
  );
  if (error) throw new Error(`profile ${account.email} failed: ${error.message}`);
}

/** Repair an existing account's metadata/profile without changing its
 *  password or clearing a `must_change_password: false` flag. */
async function repairExisting(account, found, profile) {
  const currentMeta = found.user_metadata ?? {};
  const metadataOk = metadataMatches(currentMeta, account.metadata);
  const profileOk = profileMatches(profile, account);
  if (metadataOk && profileOk) return false;

  if (!metadataOk) {
    const nextMeta = {
      ...currentMeta,
      ...account.metadata,
      must_change_password:
        typeof currentMeta.must_change_password === 'boolean'
          ? currentMeta.must_change_password
          : account.metadata.must_change_password,
    };
    const { error } = await retryNetwork(`update ${account.email}`, () =>
      supabase.auth.admin.updateUserById(found.id, { user_metadata: nextMeta }),
    );
    if (error) throw new Error(`update ${account.email} failed: ${error.message}`);
  }
  if (!profileOk) await upsertProfile(account, found.id);
  return true;
}

/** Create a missing account. If a retry discovers the account was in fact
 *  created by the failed request, return it as existing so it is repaired
 *  instead of being recreated. */
async function createAccount(account) {
  let lastError;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      const { data, error } = await supabase.auth.admin.createUser({
        email: account.email,
        password: account.password ?? defaultPassword,
        email_confirm: true,
        // Server-only marker read by handle_new_user(); public sign-ups can
        // never set app_metadata, so they always start as APPLICANT.
        app_metadata: { portal_trusted: true },
        user_metadata: account.metadata,
      });
      if (!error && data?.user) return { user: data.user, created: true };
      const message = error?.message ?? 'unknown error';
      if (/already|exists|registered|duplicate/i.test(message)) {
        const users = await listAllUsers();
        const found = users.find((user) => user.email?.toLowerCase() === account.email);
        if (found) return { user: found, created: false };
      }
      if (!NETWORK_ERROR.test(message)) {
        throw new Error(`create ${account.email} failed: ${message}`);
      }
      lastError = new Error(message);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (!NETWORK_ERROR.test(lastError.message)) throw lastError;
    }
    if (attempt < 5) await sleep(500 * 2 ** (attempt - 1));
  }
  throw new Error(`create ${account.email} failed after 5 attempts: ${lastError?.message ?? 'network error'}`);
}

async function runPool(items, concurrency, worker, onProgress) {
  let nextIndex = 0;
  let done = 0;
  async function runWorker() {
    while (nextIndex < items.length) {
      const item = items[nextIndex];
      nextIndex += 1;
      await worker(item);
      done += 1;
      if (done % 25 === 0 || done === items.length) onProgress?.(done, items.length);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, runWorker));
}

function assertUnique(accounts) {
  const emails = new Map();
  const usernames = new Map();
  for (const account of accounts) {
    const emailKey = account.email.toLowerCase();
    if (emails.has(emailKey)) {
      throw new Error(`Duplicate login email ${account.email}: ${emails.get(emailKey)} / ${account.username}`);
    }
    emails.set(emailKey, account.username);
    const usernameKey = compactLoginName(account.username);
    if (usernames.has(usernameKey)) {
      throw new Error(`Duplicate username ${account.username}: ${usernames.get(usernameKey)} / ${account.email}`);
    }
    usernames.set(usernameKey, account.email);
  }
}

async function main() {
  const students = await loadStudents();
  const studentAccounts = students.map(accountForStudent);
  const parentAccounts = buildParentAccounts(students);
  const accounts = [...studentAccounts, ...parentAccounts];
  assertUnique(accounts);

  const existing = await listAllUsers();
  const existingProfiles = new Map((await listAllProfiles()).map((row) => [row.id, row]));
  const existingByEmail = new Map(
    existing.filter((user) => user.email).map((user) => [user.email.toLowerCase(), user]),
  );

  const missing = accounts.filter((account) => !existingByEmail.has(account.email));
  const alreadyPresent = accounts.filter((account) => existingByEmail.has(account.email));
  const repairs = alreadyPresent.filter((account) => {
    const found = existingByEmail.get(account.email);
    return (
      !metadataMatches(found.user_metadata ?? {}, account.metadata) ||
      !profileMatches(existingProfiles.get(found.id), account)
    );
  });
  const unchanged = alreadyPresent.length - repairs.length;
  const studentsMissing = missing.filter((account) => account.role === 'STUDENT').length;
  const parentsMissing = missing.filter((account) => account.role === 'PARENT').length;
  const linkedChildren = new Set(parentAccounts.flatMap((account) => account.studentIds)).size;
  const noPhoneFamilies = parentAccounts.filter((account) => !account.phone).length;
  const multiChildFamilies = parentAccounts.filter((account) => account.studentIds.length > 1).length;

  console.log(`Project: ${projectRef}${DRY_RUN ? ' (DRY RUN - no writes)' : ''}`);
  console.log(`Students: ${studentAccounts.length} -> ${studentAccounts.length} student accounts`);
  console.log(
    `Parents: ${parentAccounts.length} accounts covering ${linkedChildren} pupils ` +
      `(${multiChildFamilies} multi-child families, ${noPhoneFamilies} without a valid phone)`,
  );
  console.log(
    `Existing matching accounts: ${alreadyPresent.length} (${unchanged} up to date, ${repairs.length} to repair); ` +
      `to create: ${missing.length} (${studentsMissing} students, ${parentsMissing} parents)`,
  );

  if (DRY_RUN) {
    const samples = [
      ...studentAccounts.slice(0, 3),
      ...parentAccounts.slice(0, 5),
      ...parentAccounts.filter((account) => account.studentIds.length > 1).slice(0, 3),
    ];
    for (const account of samples) {
      console.log(
        `  [${account.role}] ${account.username} | ${account.name} | ${account.email} | linked=${account.studentIds.length}`,
      );
    }
    return;
  }

  let created = 0;
  let createdStudents = 0;
  let createdParents = 0;
  let updated = 0;
  const concurrency = Math.max(1, Number(process.env.PORTAL_PROVISION_CONCURRENCY) || 4);

  if (repairs.length > 0) {
    console.log(`Repairing ${repairs.length} existing account(s) (passwords are not changed)...`);
    await runPool(
      repairs,
      concurrency,
      async (account) => {
        const found = existingByEmail.get(account.email);
        const changed = await repairExisting(account, found, existingProfiles.get(found.id));
        if (changed) updated += 1;
      },
      (done, total) => console.log(`  repaired ${done}/${total}`),
    );
  }

  if (missing.length > 0) {
    console.log(`Creating ${missing.length} account(s) with concurrency ${concurrency}...`);
    await runPool(
      missing,
      concurrency,
      async (account) => {
        const { user, created: isNew } = await createAccount(account);
        if (isNew) {
          await upsertProfile(account, user.id);
          created += 1;
          if (account.role === 'STUDENT') createdStudents += 1;
          else createdParents += 1;
        } else {
          // The create request may have succeeded on the server before the
          // connection dropped. Repair it like any other existing account
          // without resetting a password the user may already have changed.
          const profiles = await retryNetwork('reading recovered profile', () =>
            supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
          );
          if (profiles.error) throw new Error(`profile lookup ${account.email} failed: ${profiles.error.message}`);
          const changed = await repairExisting(account, user, profiles.data);
          if (changed) updated += 1;
        }
      },
      (done, total) => {
        console.log(`  processed ${done}/${total} (${created} created, ${updated} repaired)`);
      },
    );
  }

  console.log(
    `\nDone. Created ${created} (${createdStudents} students, ${createdParents} parents); ` +
      `repaired ${updated} existing accounts. Existing passwords were not changed.`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
