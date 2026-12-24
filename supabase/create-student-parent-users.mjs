#!/usr/bin/env node
/**
 * Create/repair Supabase Auth accounts for Treasure-Gold students and parents.
 *
 * - Students sign in with their admission number (e.g. TGKA/2026/001).
 * - Parents sign in with a username tied to their first child's admission
 *   number (e.g. TGKA/2026/001-P) and are displayed as "Mr. & Mrs. <Surname>".
 * - Supabase Auth requires an email for every account, so each username maps
 *   to a deterministic internal address. These addresses are not mailboxes.
 * - New accounts start with the school's temporary password and are flagged
 *   `must_change_password`, so the portal forces a private password on first
 *   sign-in. Re-running this script never resets an existing account's password.
 *
 * Uses the service-role key, so run it locally/on a trusted machine only.
 *
 * Usage (PowerShell):
 *   node --env-file=.env.local supabase/create-student-parent-users.mjs --dry-run
 *   node --env-file=.env.local supabase/create-student-parent-users.mjs
 *
 * Optional environment variables:
 *   EXPECTED_SUPABASE_PROJECT_REF  Refuse to run against any other project.
 *   PORTAL_DEFAULT_PASSWORD        Temporary password for newly created accounts.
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
    must_change_password: true,
  };
  return {
    email,
    username,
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
      must_change_password: true,
    };

    accounts.push({
      email,
      username,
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

async function listAllUsers() {
  const users = [];
  for (let page = 1; page <= 100; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listing auth users failed: ${error.message}`);
    const batch = data?.users ?? [];
    users.push(...batch);
    if (batch.length < 200 || (data?.lastPage && page >= data.lastPage)) break;
  }
  return users;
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
  const existingByEmail = new Map(
    existing.filter((user) => user.email).map((user) => [user.email.toLowerCase(), user]),
  );

  const missing = accounts.filter((account) => !existingByEmail.has(account.email));
  const alreadyPresent = accounts.filter((account) => existingByEmail.has(account.email));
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
  console.log(`Existing matching accounts: ${alreadyPresent.length}; to create: ${missing.length} (${studentsMissing} students, ${parentsMissing} parents)`);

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
  let updated = 0;
  let createdStudents = 0;
  let createdParents = 0;

  for (const account of accounts) {
    const found = existingByEmail.get(account.email);
    let userId;

    if (found) {
      // Repair metadata/profile without touching the account's password or
      // clearing a student's temporary-password flag once they have changed it.
      const currentMeta = found.user_metadata ?? {};
      const { must_change_password: _temporaryFlag, ...freshMeta } = account.metadata;
      const nextMeta = { ...currentMeta, ...freshMeta };
      if (typeof currentMeta.must_change_password !== 'boolean') {
        nextMeta.must_change_password = true;
      }
      const { data, error } = await supabase.auth.admin.updateUserById(found.id, {
        email_confirm: true,
        user_metadata: nextMeta,
      });
      if (error) throw new Error(`update ${account.email} failed: ${error.message}`);
      userId = data.user.id;
      updated += 1;
    } else {
      const { data, error } = await supabase.auth.admin.createUser({
        email: account.email,
        password: defaultPassword,
        email_confirm: true,
        user_metadata: account.metadata,
      });
      if (error) throw new Error(`create ${account.email} failed: ${error.message}`);
      userId = data.user.id;
      created += 1;
      if (account.role === 'STUDENT') createdStudents += 1;
      else createdParents += 1;
    }

    const { error: profileError } = await supabase.from('profiles').upsert(
      {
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
      },
      { onConflict: 'id' },
    );
    if (profileError) throw new Error(`profile ${account.email} failed: ${profileError.message}`);

    if ((created + updated) % 50 === 0) {
      console.log(`  processed ${created + updated}/${accounts.length} (${created} created, ${updated} updated)`);
    }
  }

  console.log(
    `\nDone. Created ${created} (${createdStudents} students, ${createdParents} parents); ` +
      `updated ${updated} existing accounts. Existing passwords were not changed.`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
