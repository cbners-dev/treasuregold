import { supabase } from '@/portal/lib/supabase';
import type {
  AuditEntry,
  PaystackMode,
  PlatformInvoice,
  PlatformPlan,
  PlatformSchool,
  PlatformSettings,
  SchoolPaystackKeys,
  SubscriptionStatus,
} from '@/portal/store/usePlatformStore';

/**
 * Supabase bridge for the software-owner console.
 *
 * Platform data lives in dedicated `platform_*` tables guarded by owner-only
 * RLS. When the owner is signed in with a real Supabase session the store reads
 * and writes there; demo/offline sign-ins keep using the local Zustand cache.
 */

let enabled = false;

export function isPlatformSyncEnabled() {
  return enabled;
}

export function disablePlatformSync() {
  enabled = false;
}

type SchoolRow = {
  id: string;
  name: string;
  short_name: string;
  division: string;
  admin_name: string;
  admin_email: string;
  phone: string;
  address: string;
  plan: string;
  subscription: string;
  monthly_fee: number;
  student_count: number;
  active: boolean;
  maintenance: boolean;
  paystack_mode: string;
  last_payment_at: string | null;
  next_renewal: string | null;
};

type KeysRow = {
  school_id: string;
  test_public: string;
  test_secret: string;
  live_public: string;
  live_secret: string;
};

type AuditRow = {
  id: string;
  at: string;
  actor: string;
  action: string;
  scope: string;
  tone: string;
};

type InvoiceRow = {
  id: string;
  school_id: string;
  school_name: string;
  amount: number;
  period: string;
  reference: string;
  status: string;
  paid_at: string;
};

type SettingsRow = {
  id: string;
  mode: string;
  test_public: string;
  test_secret: string;
  live_public: string;
  live_secret: string;
  support_email: string;
  support_phone: string;
  address: string;
  notice: string;
};

const PLANS: PlatformPlan[] = ['Starter', 'Standard', 'Premium'];
const SUBSCRIPTIONS: SubscriptionStatus[] = ['Active', 'Trial', 'Past due', 'Suspended'];

function toPlan(value: string): PlatformPlan {
  return PLANS.includes(value as PlatformPlan) ? (value as PlatformPlan) : 'Starter';
}
function toSubscription(value: string): SubscriptionStatus {
  return SUBSCRIPTIONS.includes(value as SubscriptionStatus)
    ? (value as SubscriptionStatus)
    : 'Trial';
}
function toMode(value: string): PaystackMode {
  return value === 'live' ? 'live' : 'test';
}
function dateOrToday(value: string | null): string {
  return value ? value.slice(0, 10) : new Date().toISOString().slice(0, 10);
}

function fromSchoolRow(row: SchoolRow): PlatformSchool {
  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name,
    division: row.division,
    adminName: row.admin_name,
    adminEmail: row.admin_email,
    phone: row.phone,
    address: row.address,
    plan: toPlan(row.plan),
    subscription: toSubscription(row.subscription),
    monthlyFee: row.monthly_fee,
    studentCount: row.student_count,
    active: row.active,
    maintenance: row.maintenance,
    paystackMode: toMode(row.paystack_mode),
    lastPaymentAt: dateOrToday(row.last_payment_at),
    nextRenewal: dateOrToday(row.next_renewal),
  };
}

function toSchoolRow(school: PlatformSchool): SchoolRow {
  return {
    id: school.id,
    name: school.name,
    short_name: school.shortName,
    division: school.division,
    admin_name: school.adminName,
    admin_email: school.adminEmail,
    phone: school.phone,
    address: school.address,
    plan: school.plan,
    subscription: school.subscription,
    monthly_fee: school.monthlyFee,
    student_count: school.studentCount,
    active: school.active,
    maintenance: school.maintenance,
    paystack_mode: school.paystackMode,
    last_payment_at: school.lastPaymentAt,
    next_renewal: school.nextRenewal,
  };
}

function fromKeysRow(row: KeysRow): SchoolPaystackKeys {
  return {
    testPublic: row.test_public,
    testSecret: row.test_secret,
    livePublic: row.live_public,
    liveSecret: row.live_secret,
  };
}

function fromAuditRow(row: AuditRow): AuditEntry {
  const tone = ['emerald', 'red', 'sky', 'amber'].includes(row.tone)
    ? (row.tone as AuditEntry['tone'])
    : 'sky';
  return {
    id: row.id,
    at: row.at,
    actor: row.actor,
    action: row.action,
    scope: row.scope,
    tone,
  };
}

function fromInvoiceRow(row: InvoiceRow): PlatformInvoice {
  return {
    id: row.id,
    schoolId: row.school_id,
    schoolName: row.school_name,
    amount: row.amount,
    period: row.period,
    reference: row.reference,
    status: row.status === 'Pending' || row.status === 'Failed' ? row.status : 'Paid',
    paidAt: dateOrToday(row.paid_at),
  };
}

function fromSettingsRow(row: SettingsRow): PlatformSettings {
  return {
    mode: toMode(row.mode),
    testPublic: row.test_public,
    testSecret: row.test_secret,
    livePublic: row.live_public,
    liveSecret: row.live_secret,
    supportEmail: row.support_email,
    supportPhone: row.support_phone,
    address: row.address,
    notice: row.notice,
  };
}

function toSettingsRow(settings: PlatformSettings): SettingsRow {
  return {
    id: 'owner',
    mode: settings.mode,
    test_public: settings.testPublic,
    test_secret: settings.testSecret,
    live_public: settings.livePublic,
    live_secret: settings.liveSecret,
    support_email: settings.supportEmail,
    support_phone: settings.supportPhone,
    address: settings.address,
    notice: settings.notice,
  };
}

/** Seed (or re-seed) every platform table from a full console snapshot.
 *  Schools are written first because keys and invoices reference them. */
async function seedPlatform(state: {
  schools: PlatformSchool[];
  audit: AuditEntry[];
  invoices: PlatformInvoice[];
  settings: PlatformSettings;
  schoolKeys: Record<string, SchoolPaystackKeys>;
}): Promise<{ error: { message: string } | null }> {
  if (!supabase) return { error: null };

  const schools = await supabase
    .from('platform_schools')
    .upsert(state.schools.map(toSchoolRow), { onConflict: 'id' });
  if (schools.error) return schools;

  const results = await Promise.all([
    supabase.from('platform_audit').upsert(state.audit.map((entry) => ({
      id: entry.id,
      at: entry.at,
      actor: entry.actor,
      action: entry.action,
      scope: entry.scope,
      tone: entry.tone,
    })), { onConflict: 'id' }),
    supabase.from('platform_invoices').upsert(state.invoices.map((invoice) => ({
      id: invoice.id,
      school_id: invoice.schoolId,
      school_name: invoice.schoolName,
      amount: invoice.amount,
      period: invoice.period,
      reference: invoice.reference,
      status: invoice.status,
      paid_at: invoice.paidAt,
    })), { onConflict: 'id' }),
    supabase.from('platform_settings').upsert(toSettingsRow(state.settings), { onConflict: 'id' }),
    supabase.from('platform_school_keys').upsert(
      Object.entries(state.schoolKeys).map(([schoolId, keys]) => ({
        school_id: schoolId,
        test_public: keys.testPublic,
        test_secret: keys.testSecret,
        live_public: keys.livePublic,
        live_secret: keys.liveSecret,
      })),
      { onConflict: 'school_id' },
    ),
  ]);

  return results.find((result) => result.error) ?? { error: null };
}

/** Hydrate the platform console from Supabase when the owner has a real
 *  session. Seeds the platform tables from the bundled demo data if empty. */
export async function bootstrapPlatform(): Promise<boolean> {
  if (!supabase) return false;

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  const { useAuthStore } = await import('@/portal/store/useAuthStore');
  const role = useAuthStore.getState().user?.role;
  if (sessionError || !sessionData.session || role !== 'SOFTWARE_OWNER') {
    enabled = false;
    return false;
  }

  const [schoolsRes, keysRes, auditRes, invoicesRes, settingsRes] = await Promise.all([
    supabase.from('platform_schools').select('*').order('created_at', { ascending: true }),
    supabase.from('platform_school_keys').select('*'),
    supabase.from('platform_audit').select('*').order('at', { ascending: false }).limit(200),
    supabase.from('platform_invoices').select('*').order('paid_at', { ascending: false }).limit(200),
    supabase.from('platform_settings').select('*').eq('id', 'owner').maybeSingle(),
  ]);

  if (schoolsRes.error || keysRes.error || auditRes.error || invoicesRes.error || settingsRes.error) {
    console.warn(
      '[platform] could not load owner data:',
      schoolsRes.error?.message ??
        keysRes.error?.message ??
        auditRes.error?.message ??
        invoicesRes.error?.message ??
        settingsRes.error?.message,
    );
    enabled = false;
    return false;
  }

  const { usePlatformStore } = await import('@/portal/store/usePlatformStore');
  const local = usePlatformStore.getState();

  if (!schoolsRes.data || schoolsRes.data.length === 0) {
    // First run against this project: copy the bundled demo data up once.
    enabled = true;
    const seeded = await seedPlatform(local);
    if (seeded.error) {
      console.warn('[platform] seeding failed:', seeded.error.message);
      enabled = false;
      return false;
    }
    // An owner can save keys or switch a school's mode while the first seed
    // is still in flight. Those writes were ignored while sync was disabled,
    // so copy the latest local snapshot up as well.
    const latest = usePlatformStore.getState();
    if (latest !== local) {
      const reseeded = await seedPlatform(latest);
      if (reseeded.error) {
        console.warn('[platform] seeding latest changes failed:', reseeded.error.message);
        enabled = false;
        return false;
      }
    }
    return true;
  }

  const keysMap: Record<string, SchoolPaystackKeys> = {};
  for (const row of (keysRes.data ?? []) as KeysRow[]) {
    keysMap[row.school_id] = fromKeysRow(row);
  }

  // Never let placeholder demo keys from the database overwrite real keys
  // that were saved locally (for example while a previous session was still
  // in offline mode). Repair those rows upward instead of discarding them.
  const emptyKeys: SchoolPaystackKeys = { testPublic: '', testSecret: '', livePublic: '', liveSecret: '' };
  const usable = (value: string | undefined) => {
    const trimmed = (value ?? '').trim();
    return Boolean(trimmed) && !/demo/i.test(trimmed);
  };
  const repairs: Array<PromiseLike<unknown>> = [];
  for (const row of (schoolsRes.data as SchoolRow[])) {
    const localKeys = local.schoolKeys[row.id];
    if (!localKeys) continue;
    const dbKeys = keysMap[row.id] ?? emptyKeys;
    const pick = (dbValue: string, localValue: string) => {
      const dbTrimmed = (dbValue ?? '').trim();
      const localTrimmed = (localValue ?? '').trim();
      if (usable(dbTrimmed)) return dbTrimmed;
      if (usable(localTrimmed)) return localTrimmed;
      return dbTrimmed || localTrimmed;
    };
    const merged: SchoolPaystackKeys = {
      testPublic: pick(dbKeys.testPublic, localKeys.testPublic),
      testSecret: pick(dbKeys.testSecret, localKeys.testSecret),
      livePublic: pick(dbKeys.livePublic, localKeys.livePublic),
      liveSecret: pick(dbKeys.liveSecret, localKeys.liveSecret),
    };
    if (
      merged.testPublic !== dbKeys.testPublic ||
      merged.testSecret !== dbKeys.testSecret ||
      merged.livePublic !== dbKeys.livePublic ||
      merged.liveSecret !== dbKeys.liveSecret
    ) {
      keysMap[row.id] = merged;
      repairs.push(
        supabase
          .from('platform_school_keys')
          .upsert(
            {
              school_id: row.id,
              test_public: merged.testPublic,
              test_secret: merged.testSecret,
              live_public: merged.livePublic,
              live_secret: merged.liveSecret,
            },
            { onConflict: 'school_id' },
          )
          .then(({ error }) => warn('school keys repair', error)),
      );
    }
  }
  if (repairs.length > 0) await Promise.all(repairs);

  usePlatformStore.setState({
    schools: (schoolsRes.data as SchoolRow[]).map(fromSchoolRow),
    audit: ((auditRes.data ?? []) as AuditRow[]).map(fromAuditRow),
    invoices: ((invoicesRes.data ?? []) as InvoiceRow[]).map(fromInvoiceRow),
    settings: settingsRes.data ? fromSettingsRow(settingsRes.data as SettingsRow) : local.settings,
    schoolKeys: keysMap,
  });

  enabled = true;
  return true;
}

/* ------------------------------ write-through ----------------------------- */

function warn(scope: string, error: { message: string } | null) {
  if (error) console.warn(`[platform] ${scope} sync failed:`, error.message);
}

export function persistSchool(school: PlatformSchool) {
  if (!enabled || !supabase) return;
  void supabase.from('platform_schools').upsert(toSchoolRow(school), { onConflict: 'id' }).then(({ error }) => warn('school', error));
}

export function persistSchoolDelete(id: string) {
  if (!enabled || !supabase) return;
  void supabase.from('platform_schools').delete().eq('id', id).then(({ error }) => warn('school delete', error));
}

export function persistSchoolKeys(schoolId: string, keys: SchoolPaystackKeys) {
  if (!enabled || !supabase) return;
  void supabase
    .from('platform_school_keys')
    .upsert(
      {
        school_id: schoolId,
        test_public: keys.testPublic,
        test_secret: keys.testSecret,
        live_public: keys.livePublic,
        live_secret: keys.liveSecret,
      },
      { onConflict: 'school_id' },
    )
    .then(({ error }) => warn('school keys', error));
}

export function persistAudit(entry: AuditEntry) {
  if (!enabled || !supabase) return;
  void supabase
    .from('platform_audit')
    .upsert(
      {
        id: entry.id,
        at: entry.at,
        actor: entry.actor,
        action: entry.action,
        scope: entry.scope,
        tone: entry.tone,
      },
      { onConflict: 'id' },
    )
    .then(({ error }) => warn('audit', error));
}

export function persistInvoice(invoice: PlatformInvoice) {
  if (!enabled || !supabase) return;
  void supabase
    .from('platform_invoices')
    .upsert(
      {
        id: invoice.id,
        school_id: invoice.schoolId,
        school_name: invoice.schoolName,
        amount: invoice.amount,
        period: invoice.period,
        reference: invoice.reference,
        status: invoice.status,
        paid_at: invoice.paidAt,
      },
      { onConflict: 'id' },
    )
    .then(({ error }) => warn('invoice', error));
}

export function persistSettings(settings: PlatformSettings) {
  if (!enabled || !supabase) return;
  void supabase
    .from('platform_settings')
    .upsert(toSettingsRow(settings), { onConflict: 'id' })
    .then(({ error }) => warn('settings', error));
}

export async function persistResetPlatform(state: {
  schools: PlatformSchool[];
  audit: AuditEntry[];
  invoices: PlatformInvoice[];
  settings: PlatformSettings;
  schoolKeys: Record<string, SchoolPaystackKeys>;
}) {
  if (!enabled || !supabase) return;
  const { error } = await seedPlatform(state);
  warn('reset', error);
}

/* --------------------------- school subscription -------------------------- */

export interface PlatformPublicConfig {
  mode: PaystackMode;
  testPublicKey: string;
  livePublicKey: string;
  supportEmail: string;
  supportPhone: string;
  notice: string;
}

/** Load the platform schools and invoices the signed-in school admin is bound
 *  to. RLS on the `platform_*` tables does the tenant filtering server-side. */
export async function fetchSchoolSubscriptions(): Promise<{
  live: boolean;
  schools: PlatformSchool[];
  invoices: PlatformInvoice[];
  config: PlatformPublicConfig | null;
}> {
  if (!supabase) return { live: false, schools: [], invoices: [], config: null };

  const { data: schoolRows, error } = await supabase
    .from('platform_schools')
    .select('*')
    .order('created_at', { ascending: true });
  if (error || !schoolRows) {
    return { live: false, schools: [], invoices: [], config: null };
  }

  const schools = (schoolRows as SchoolRow[]).map(fromSchoolRow);
  const ids = schools.map((school) => school.id);

  let invoices: PlatformInvoice[] = [];
  if (ids.length > 0) {
    const { data: invoiceRows } = await supabase
      .from('platform_invoices')
      .select('*')
      .in('school_id', ids)
      .order('paid_at', { ascending: false });
    invoices = ((invoiceRows ?? []) as InvoiceRow[]).map(fromInvoiceRow);
  }

  const { data: configData } = await supabase.rpc('platform_public_config');
  const raw = (configData ?? null) as Record<string, unknown> | null;
  const config: PlatformPublicConfig | null = raw
    ? {
        mode: toMode(String(raw.mode ?? 'test')),
        testPublicKey: String(raw.testPublicKey ?? ''),
        livePublicKey: String(raw.livePublicKey ?? ''),
        supportEmail: String(raw.supportEmail ?? ''),
        supportPhone: String(raw.supportPhone ?? ''),
        notice: String(raw.notice ?? ''),
      }
    : null;

  return { live: true, schools, invoices, config };
}

/** Record a subscription payment for the caller's own school. The RPC is the
 *  enforcement point: it verifies the admin is bound to the school and updates
 *  the invoice and renewal atomically. */
export async function recordSchoolSubscriptionPayment(input: {
  schoolId: string;
  amount: number;
  reference: string;
  method: string;
}): Promise<{
  ok: boolean;
  error?: string;
  invoiceId?: string;
  reference?: string;
  alreadyRecorded?: boolean;
}> {
  if (!supabase) return { ok: false, error: 'Online billing is unavailable right now.' };

  const { data, error } = await supabase.rpc('record_school_subscription_payment', {
    p_school_id: input.schoolId,
    p_amount: Math.round(input.amount),
    p_reference: input.reference,
    p_method: input.method,
  });
  if (error) return { ok: false, error: error.message };

  const payload = (data ?? {}) as {
    ok?: boolean;
    invoice_id?: string;
    reference?: string;
    alreadyRecorded?: boolean;
  };
  return {
    ok: payload.ok !== false,
    invoiceId: payload.invoice_id,
    reference: payload.reference ?? input.reference,
    alreadyRecorded: payload.alreadyRecorded,
  };
}
