import { resultTotal, type Student, type TermResult } from '@/portal/store/useDataStore';

export interface ClassPositionResult {
  /** 1-based position among classmates with a published result, or 0 when the student has none. */
  position: number;
  /** Number of classmates with a published result. */
  classSize: number;
}

function averageFor(result: TermResult, division: Student['division']): number {
  if (!result.subjects.length) return 0;
  const total = result.subjects.reduce((sum, subject) => sum + resultTotal(subject, division), 0);
  return Math.round((total / result.subjects.length) * 10) / 10;
}

/**
 * Academic class position from each pupil's latest published term result.
 * Pupils without a published result are not ranked, so a class with no results
 * never shows a misleading "1st in class" badge.
 */
export function classPositionFor(
  student: Pick<Student, 'id' | 'className' | 'division'>,
  students: Student[],
  results: TermResult[],
): ClassPositionResult {
  const peers = students.filter(
    (peer) => peer.className === student.className && peer.division === student.division,
  );
  const ranked = peers
    .map((peer) => {
      const latest = results
        .filter((item) => item.studentId === peer.id)
        .sort((a, b) => (a.term < b.term ? -1 : 1))
        .pop();
      return { id: peer.id, average: latest ? averageFor(latest, peer.division) : null };
    })
    .filter((row): row is { id: string; average: number } => row.average !== null)
    .sort((a, b) => b.average - a.average);

  const index = ranked.findIndex((row) => row.id === student.id);
  return { position: index >= 0 ? index + 1 : 0, classSize: ranked.length };
}
