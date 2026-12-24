import type { DivisionKey } from '@/portal/store/useDataStore';

/**
 * Canonical class lists for the portal and admissions forms.
 * Keep the order aligned with the school's progression: Creche is youngest.
 */
export const NURSERY_PRIMARY_CLASSES = [
  'Creche',
  'Nursery 1',
  'Nursery 2',
  'KG 1',
  'KG 2',
  'Primary 1',
  'Primary 2',
  'Primary 3',
  'Primary 4',
  'Primary 5',
  'Primary 6',
];

export const HIGH_SCHOOL_CLASSES = ['JSS 1', 'JSS 2', 'JSS 3', 'SSS 1', 'SSS 2', 'SSS 3'];

export const CLASSES_BY_DIVISION: Record<DivisionKey, string[]> = {
  NURSERY_PRIMARY: NURSERY_PRIMARY_CLASSES,
  HIGH_SCHOOL: HIGH_SCHOOL_CLASSES,
};

/**
 * Maps legacy or alternate spellings to the current class names. Older data
 * used a single "Kindergarten" class, which is split into KG 1 and KG 2; the
 * existing KG 2 cohort keeps its records under "KG 2".
 */
export function normaliseClassName(className: string): string {
  const trimmed = className.trim();
  if (/^kindergarten$/i.test(trimmed)) return 'KG 2';
  if (/^kg[\s.-]*1$/i.test(trimmed)) return 'KG 1';
  if (/^kg[\s.-]*2$/i.test(trimmed)) return 'KG 2';
  if (/^cr[eèé]che$/i.test(trimmed)) return 'Creche';
  return trimmed;
}
