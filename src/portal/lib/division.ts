import { useAuthStore } from '@/portal/store/useAuthStore';
import { useDivisionStore } from '@/portal/store/useDivisionStore';
import type { Division } from '@/portal/store/useAuthStore';
import type { DivisionKey } from '@/portal/store/useDataStore';

/**
 * The division the portal is currently viewing.
 *
 * Users assigned to one school always see that school. Users with access to
 * both schools (division "ALL") pick one of the two schools, so content from
 * Tresure-Gold Kiddies Academy and Tresure-Gold Academy is never
 * mixed in the same view.
 */
/** True when a record belongs to the active division (or is shared with both). */
export function divisionMatches(active: DivisionKey, target?: Division | null) {
  return !target || target === 'ALL' || target === active;
}

export function useActiveDivision() {
  const userDivision = useAuthStore((s) => s.user?.division);
  const selected = useDivisionStore((s) => s.division);
  const setDivision = useDivisionStore((s) => s.setDivision);

  const canSwitch = userDivision === 'ALL';
  const division: DivisionKey = canSwitch
    ? selected
    : ((userDivision as DivisionKey | undefined) ?? 'NURSERY_PRIMARY');

  return { division, canSwitch, setDivision, userDivision: userDivision as Division | undefined };
}
