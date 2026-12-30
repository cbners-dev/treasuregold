import { effectiveFeatures, isPlatformPlan, type Feature, type PlatformPlan } from '@/portal/lib/plans';
import { useEntitlementStore, type EntitlementSchool } from '@/portal/store/useEntitlementStore';

/**
 * Resolve the effective school plan and feature entitlements for the signed-in
 * user.
 *
 * Live sessions use the `my_school_entitlements` RPC, which matches the user's
 * email to their school tenant(s) server-side and returns the plan plus any
 * platform-owner feature overrides. Offline/demo sessions derive the same data
 * from the local platform store so plan gating still works without a session.
 */

interface LocalSchool {
  id: string;
  name: string;
  shortName: string;
  division: string;
  adminEmail: string;
  plan: PlatformPlan;
  subscription: string;
  active: boolean;
}

function schoolMatchesDivision(schoolDivision: string, profileDivision: string): boolean {
  const d = (schoolDivision ?? '').toLowerCase();
  const isKiddies = d.includes('kidd');
  if (profileDivision === 'HIGH_SCHOOL') {
    return d.includes('high') || d.includes('secondary') || (d.includes('academy') && !isKiddies);
  }
  if (profileDivision === 'NURSERY_PRIMARY') {
    return d.includes('nursery') || d.includes('primary') || isKiddies;
  }
  return true;
}

const SCHOOL_ROLES: ReadonlySet<string> = new Set([
  'SUPER_ADMIN',
  'ADMIN',
  'ADMIN_PRIMARY',
  'ADMIN_SECONDARY',
  'REGISTRAR',
  'ACCOUNTANT',
  'LIBRARIAN',
  'TEACHER',
  'PARENT',
  'STUDENT',
]);

function matchLocalSchools(
  schools: LocalSchool[],
  email: string,
  profileDivision?: string,
  profileRole?: string,
): LocalSchool[] {
  const target = email.trim().toLowerCase();
  if (!target) return [];
  // Explicit admin bindings win over shared email domains.
  const explicit = schools.filter(
    (school) => (school.adminEmail ?? '').trim().toLowerCase() === target,
  );
  if (explicit.length > 0) return explicit;
  const domainMatches = schools.filter((school) => {
    const adminEmail = (school.adminEmail ?? '').trim().toLowerCase();
    const domain = adminEmail.split('@')[1];
    if (!domain) return false;
    // Match the exact domain and school subdomains such as
    // students.treasuregold.edu.ng / parents.treasuregold.edu.ng.
    return target.endsWith(`@${domain}`) || target.endsWith(`.${domain}`);
  });
  if (domainMatches.length > 0) {
    if (profileDivision && profileDivision !== 'ALL') {
      const narrowed = domainMatches.filter((school) =>
        schoolMatchesDivision(school.division, profileDivision),
      );
      if (narrowed.length > 0) return narrowed;
    }
    return domainMatches;
  }
  // Staff and pupils who sign in with an external address (for example a
  // teacher's personal email) are matched to active schools by their profile
  // division, mirroring the my_school_entitlements RPC.
  if (!profileRole || !SCHOOL_ROLES.has(profileRole)) return [];
  return schools.filter((school) => {
    if (!school.active) return false;
    if (!profileDivision || profileDivision === 'ALL') return true;
    if (profileDivision !== 'HIGH_SCHOOL' && profileDivision !== 'NURSERY_PRIMARY') return true;
    return schoolMatchesDivision(school.division, profileDivision);
  });
}

function buildSchools(
  matched: LocalSchool[],
  overridesBySchool: Record<string, Record<string, boolean>>,
): EntitlementSchool[] {
  return matched.map((school) => ({
    id: school.id,
    name: school.name,
    shortName: school.shortName,
    division: school.division,
    adminEmail: school.adminEmail,
    plan: isPlatformPlan(school.plan) ? school.plan : 'Basic',
    subscription: school.subscription,
    active: school.active,
    features: effectiveFeatures(
      isPlatformPlan(school.plan) ? school.plan : 'Basic',
      overridesBySchool[school.id],
    ),
  }));
}

function unionFeatures(schools: EntitlementSchool[]): Feature[] {
  const set = new Set<Feature>();
  for (const school of schools) {
    for (const feature of school.features) set.add(feature);
  }
  return [...set];
}

export function resolveLocalEntitlements(
  email: string,
  schools: LocalSchool[],
  overridesBySchool: Record<string, Record<string, boolean>>,
  profileDivision?: string,
  profileRole?: string,
): { schools: EntitlementSchool[]; features: Feature[] } | null {
  const matched = matchLocalSchools(schools, email, profileDivision, profileRole);
  if (matched.length === 0) return null;
  const resolved = buildSchools(matched, overridesBySchool);
  return { schools: resolved, features: unionFeatures(resolved) };
}

export async function bootstrapEntitlements(): Promise<void> {
  const { useAuthStore } = await import('@/portal/store/useAuthStore');
  const user = useAuthStore.getState().user;

  if (!user) {
    useEntitlementStore.getState().reset();
    return;
  }

  if (user.role === 'SOFTWARE_OWNER') {
    useEntitlementStore.getState().setResolved({
      source: 'owner',
      schools: [],
      features: null,
    });
    return;
  }

  // Prefer the live server-side resolution when a real Supabase session exists.
  try {
    const { supabase } = await import('@/portal/lib/supabase');
    if (supabase) {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session) {
        const { fetchMySchoolEntitlements } = await import('@/portal/lib/platformSync');
        const remote = await fetchMySchoolEntitlements();
        if (remote.live) {
          if (remote.schools.length > 0) {
            const resolved = buildSchools(remote.schools, remote.overrides);
            useEntitlementStore.getState().setResolved({
              source: 'remote',
              schools: resolved,
              features: unionFeatures(resolved),
            });
            return;
          }
          // Live lookup succeeded but no tenant matches this account: keep the
          // entry-level plan so features can never silently exceed a plan.
          useEntitlementStore.getState().setResolved({
            source: 'none',
            schools: [],
            features: effectiveFeatures('Basic'),
          });
          return;
        }
      }
    }
  } catch (error) {
    console.warn(
      '[entitlements] live lookup failed, using local plan data:',
      error instanceof Error ? error.message : error,
    );
  }

  // Offline / demo fallback: derive from the local platform console cache.
  const { usePlatformStore } = await import('@/portal/store/usePlatformStore');
  const local = usePlatformStore.getState();
  const resolved = resolveLocalEntitlements(
    user.email,
    local.schools,
    local.featureOverrides ?? {},
    user.division,
    user.role,
  );
  if (resolved) {
    useEntitlementStore.getState().setResolved({
      source: 'local',
      schools: resolved.schools,
      features: resolved.features,
    });
    return;
  }

  useEntitlementStore.getState().setResolved({
    source: 'none',
    schools: [],
    features: effectiveFeatures('Basic'),
  });
}

export function resetEntitlements(): void {
  useEntitlementStore.getState().reset();
}
