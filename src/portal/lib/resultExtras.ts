import type { Division } from '@/portal/store/useAuthStore';
import type { DivisionKey } from '@/portal/store/useDataStore';

/** School name printed on the report sheet for each section. */
export function resultSchoolName(
  division: DivisionKey | Division | string | null | undefined,
): string {
  return division === 'HIGH_SCHOOL' ? 'Tresure-Gold Academy' : 'Tresure-Gold Kiddies Academy';
}

/** Psychomotor traits assessed by the Tresure-Gold Kiddies Academy class teacher. */
export const PSYCHOMOTOR_TRAITS = [
  { key: 'handwriting', label: 'Handwriting' },
  { key: 'neatness', label: 'Neatness' },
  { key: 'expression', label: 'Verbal Expression' },
  { key: 'sports', label: 'Sports & Physical Skills' },
  { key: 'creativity', label: 'Creativity & Arts' },
  { key: 'social', label: 'Social Behaviour' },
] as const;

export const PSYCHOMOTOR_RATINGS = [
  'Excellent',
  'Very Good',
  'Good',
  'Fair',
  'Needs Improvement',
] as const;

export type PsychomotorRatings = Record<string, string>;

export function psychomotorComplete(ratings: PsychomotorRatings | undefined | null): boolean {
  if (!ratings) return false;
  return PSYCHOMOTOR_TRAITS.every((trait) => Boolean(String(ratings[trait.key] ?? '').trim()));
}

/** Escape user-entered text before embedding it in a printable HTML report. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
