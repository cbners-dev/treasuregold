import { useEffect, useMemo, useState } from 'react';
import { Award, CalendarDays, CheckCircle2, Loader2, Printer, Save, Search } from 'lucide-react';
import { useAuthStore } from '@/portal/store/useAuthStore';
import {
  divisionName,
  fullName,
  getTeacherAssignment,
  gradeFor,
  naira,
  resultAccessGate,
  resultCAScore,
  resultSchemeForDivision,
  resultTotal,
  teacherClassNames,
  teacherSubjects,
  useDataStore,
  type ResultScheme,
  type Student,
  type TermResult,
} from '@/portal/store/useDataStore';
import { Badge, EmptyState, Field, Modal, Panel, fieldClass } from '@/portal/components/portal/ui';
import { canManage, isAdminRole } from '@/portal/lib/access';
import { useActiveDivision } from '@/portal/lib/division';
import { flushDataNow } from '@/portal/lib/dataSync';
import { isSupabaseConfigured } from '@/portal/lib/supabase';
import {
  PSYCHOMOTOR_RATINGS,
  PSYCHOMOTOR_TRAITS,
  escapeHtml,
  psychomotorComplete,
  resultSchoolName,
} from '@/portal/lib/resultExtras';
import { cn } from '@/portal/lib/cn';

const TERMS = ['First Term', 'Second Term', 'Third Term'] as const;
const PRESET_SESSIONS = ['2024/2025', '2025/2026', '2026/2027'];
const DIVISION_OPTIONS = ['NURSERY_PRIMARY', 'HIGH_SCHOOL'] as const;

function clampScoreInput(raw: string, max: number): string {
  if (raw.trim() === '') return '';
  const n = Number(raw);
  if (!Number.isFinite(n)) return '0';
  return String(Math.max(0, Math.min(max, Math.round(n * 100) / 100)));
}

/** Human-readable assessment structure, e.g. "CA1 (20) + CA2 (20) + Exam (60) = 100". */
function schemeSummary(scheme: ResultScheme): string {
  const cas = Array.from({ length: scheme.caCount }, (_, i) => `CA${i + 1} (${scheme.caMax})`);
  return `${cas.join(' + ')} + Exam (${scheme.examMax}) = ${scheme.caTotalMax + scheme.examMax}`;
}

export default function PortalResults() {
  const user = useAuthStore((s) => s.user);
  const { division: activeDivision, canSwitch, setDivision } = useActiveDivision();
  const { students, results, feeCategories, payments, teacherAssignments, platformSettings, upsertTermResult } = useDataStore();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeSession = platformSettings?.currentSession || '2026/2027';
  const activeTerm = platformSettings?.currentTerm || 'First Term';
  const isAdmin = isAdminRole(user?.role);

  const [setupSession, setSetupSession] = useState(activeSession);
  const [setupTerm, setSetupTerm] = useState(activeTerm);
  const [savingSetup, setSavingSetup] = useState(false);
  const [setupMsg, setSetupMsg] = useState('');
  const [setupError, setSetupError] = useState('');

  useEffect(() => {
    setSetupSession(activeSession);
    setSetupTerm(activeTerm);
  }, [activeSession, activeTerm]);

  const saveActiveTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError('');
    setSetupMsg('');
    const session = setupSession.trim();
    const term = setupTerm.trim();
    if (!session || !term) {
      setSetupError('Enter a session and choose a term.');
      return;
    }
    const existingHistory = platformSettings?.sessionHistory ?? [];
    const nextHistory = existingHistory.some((item) => item.session === session && item.term === term)
      ? existingHistory
      : [...existingHistory, { session, term }];
    setSavingSetup(true);
    useDataStore.setState({
      platformSettings: { currentSession: session, currentTerm: term, sessionHistory: nextHistory },
    });
    const ok = isSupabaseConfigured ? await flushDataNow() : true;
    setSavingSetup(false);
    if (!ok) {
      setSetupError('Saved on this device, but the cloud write failed. It will retry automatically.');
      return;
    }
    setEntrySession(session);
    setEntryTerm(term);
    setSetupMsg(`${session} · ${term} is now the active session and term.`);
    window.setTimeout(() => setSetupMsg(''), 4000);
  };

  const chooseSection = (division: 'NURSERY_PRIMARY' | 'HIGH_SCHOOL') => {
    if (!canSwitch || division === activeDivision) return;
    setDivision(division);
    setEntryClass('');
    setEntryStudentId('');
    setEntryRows([]);
    setSelectedId(null);
  };

  const isFamily = user?.role === 'PARENT' || user?.role === 'STUDENT';
  const canEditResults = canManage(user?.role, 'results');
  const myAssignment = getTeacherAssignment(teacherAssignments, user?.id, user?.legacyId);
  const myClasses = teacherClassNames(myAssignment);
  const mySubjects = teacherSubjects(myAssignment);

  const scopedStudents = useMemo(() => {
    if (!user) return [];
    if (isFamily)
      return students.filter(
        (s) => (user.linkedStudentIds ?? []).includes(s.id) && (!canSwitch || s.division === activeDivision),
      );
    return students.filter((s) => {
      if (s.division !== activeDivision) return false;
      if (user.role === 'TEACHER' && myClasses.length > 0) return myClasses.includes(s.className);
      return true;
    });
  }, [students, user, isFamily, myClasses, activeDivision, canSwitch]);

  const [entryClass, setEntryClass] = useState('');
  const [entrySession, setEntrySession] = useState(activeSession);
  const [entryTerm, setEntryTerm] = useState(activeTerm);
  const [entryStudentId, setEntryStudentId] = useState('');
  const [entryRows, setEntryRows] = useState<Array<{subject:string; ca1:string; ca2:string; ca3:string; exam:string; remark:string}>>([]);
  const [entryTeacherRemark, setEntryTeacherRemark] = useState('');
  const [entryPsychomotor, setEntryPsychomotor] = useState<Record<string, string>>({});
  const [entryMsg, setEntryMsg] = useState('');
  const [entryError, setEntryError] = useState('');

  useEffect(() => {
    setEntrySession(activeSession);
    setEntryTerm(activeTerm);
  }, [activeSession, activeTerm]);

  const sessionOptions = useMemo(
    () =>
      Array.from(
        new Set([
          ...PRESET_SESSIONS,
          activeSession,
          entrySession,
          ...(platformSettings?.sessionHistory ?? []).map((item) => item.session),
        ]),
      ).sort(),
    [activeSession, entrySession, platformSettings?.sessionHistory],
  );

  const entryClasses = useMemo(() => {
    const all = [...new Set(scopedStudents.map((s) => s.className))].sort();
    if (user?.role === 'TEACHER' && myClasses.length > 0) return all.filter((c) => myClasses.includes(c));
    return all;
  }, [scopedStudents, user?.role, myClasses]);

  const entryStudents = useMemo(() => scopedStudents.filter((s) => !entryClass || s.className === entryClass).sort((a,b)=>a.surname.localeCompare(b.surname)), [scopedStudents, entryClass]);

  const loadEntryRows = (studentId: string, className: string, session: string, term: string) => {
    const existing = results.find((r) => r.studentId === studentId && r.session === session && r.term === term);
    const student = students.find((s) => s.id === studentId);
    const scheme = resultSchemeForDivision(student?.division ?? activeDivision);
    const classStudents = students.filter((s) => s.className === className && s.division === activeDivision);
    const fromClass = classStudents.flatMap((s) => (results.find((r)=>r.studentId===s.id && r.session===session && r.term===term)?.subjects ?? []).map((x)=>x.subject));
    const baseSubjects = existing?.subjects?.map((x)=>x.subject) ?? [...new Set(fromClass)];
    const subjectPool = (user?.role === 'TEACHER' && mySubjects.length > 0)
      ? mySubjects
      : (baseSubjects.length > 0 ? baseSubjects : ['Mathematics','English Language','Basic Science','Social Studies','Civic Education']);
    const rows = subjectPool.map((sub) => {
      const found = existing?.subjects.find((x) => x.subject.toLowerCase() === sub.toLowerCase());
      return {
        subject: sub,
        ca1: found?.ca1 != null ? String(found.ca1) : found?.ca != null ? String(found.ca) : '',
        ca2: found?.ca2 != null ? String(found.ca2) : '',
        ca3: scheme.caCount === 3 && found?.ca3 != null ? String(found.ca3) : '',
        exam: found?.exam != null ? String(found.exam) : '',
        remark: found?.remark ?? '',
      };
    });
    setEntryRows(rows);
    setEntryTeacherRemark(existing?.teacherRemark ?? '');
    setEntryPsychomotor(existing?.psychomotor ?? {});
    setEntryError('');
  };

  const filtered = scopedStudents
    .filter((s) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return `${s.firstName} ${s.surname} ${s.className} ${s.admissionNo}`.toLowerCase().includes(q);
    })
    .sort((a, b) => a.surname.localeCompare(b.surname));

  const activeStudent =
    (isFamily ? scopedStudents[0] : scopedStudents.find((s) => s.id === selectedId)) ?? null;
  const [familyChildId, setFamilyChildId] = useState<string | null>(null);
  const familyChild = scopedStudents.find((s) => s.id === familyChildId) ?? activeStudent;
  const modalStudent = isFamily ? familyChild : scopedStudents.find((s) => s.id === selectedId) ?? null;
  const resultForStudent = (studentId: string | null | undefined) => {
    if (!studentId) return undefined;
    const forStudent = results.filter((r) => r.studentId === studentId);
    return (
      forStudent.find((r) => r.session === activeSession && r.term === activeTerm) ??
      forStudent.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))[0]
    );
  };
  const activeResult = resultForStudent(isFamily ? familyChild?.id : selectedId);
  const entryStudent = scopedStudents.find((s) => s.id === entryStudentId) ?? null;
  const entryScheme = resultSchemeForDivision(entryStudent?.division ?? activeDivision);
  const entryColumns = useMemo(() => {
    const caColumns = (['ca1', 'ca2', 'ca3'] as const)
      .slice(0, entryScheme.caCount)
      .map((key, index) => ({
        key,
        label: `CA${index + 1} (${entryScheme.caMax})`,
        max: entryScheme.caMax,
      }));
    return [
      ...caColumns,
      { key: 'exam' as const, label: `Exam (${entryScheme.examMax})`, max: entryScheme.examMax },
    ];
  }, [entryScheme]);
  const entryIsPrimary = entryScheme.division === 'NURSERY_PRIMARY';
  const entryClassName = entryClass || entryStudent?.className || '';
  const entryCanEditPrimaryExtras =
    entryIsPrimary &&
    (user?.role !== 'TEACHER' || myClasses.includes(entryClassName));

  const gateFor = (student: Student | null | undefined) => {
    if (!student) return { allowed: true, shortfall: 0, totalBilled: 0, gatedCategoryNames: [] as string[], requiredAmount: 0 };
    const totalPaid = payments.filter((p) => p.studentId === student.id).reduce((sum, p) => sum + p.amount, 0);
    return resultAccessGate(feeCategories, student, totalPaid);
  };
  const familyGate = gateFor(familyChild);
  const modalGate = gateFor(modalStudent);
  const canViewFamilyResult = !isFamily || familyGate.allowed;
  const canViewModalResult = !isFamily || modalGate.allowed;

  const printReport = (student: Student, result: TermResult) => {
    const win = window.open('', '_blank', 'width=860,height=980');
    if (!win) return;
    const signatureUrl = user?.signatureUrl;
    const scheme = resultSchemeForDivision(student.division);
    const isPrimary = student.division !== 'HIGH_SCHOOL';
    const caHeaders = Array.from(
      { length: scheme.caCount },
      (_, i) => `<th>CA${i + 1} (${scheme.caMax})</th>`,
    ).join('');
    const remarkHeader = isPrimary ? '' : "<th>Teacher's Remark</th>";
    const rows = result.subjects
      .map((s) => {
        const ca = resultCAScore(s, student.division);
        const total = resultTotal(s, student.division);
        const caCells = Array.from(
          { length: scheme.caCount },
          (_, i) => `<td>${(i === 0 ? s.ca1 : i === 1 ? s.ca2 : s.ca3) ?? '-'}</td>`,
        ).join('');
        const remarkCell = isPrimary ? '' : `<td>${escapeHtml(s.remark || '—')}</td>`;
        return `<tr><td>${escapeHtml(s.subject)}</td>${caCells}<td>${ca}</td><td>${s.exam ?? 0}</td><td><strong>${total}</strong></td><td>${gradeFor(total).grade}</td>${remarkCell}</tr>`;
      })
      .join('');
    const sigBlock = signatureUrl ? `<img src="${escapeHtml(signatureUrl)}" alt="Signature" style="height:48px;object-fit:contain;display:block;margin-bottom:4px" />` : '<div style="height:48px"></div>';
    const total = result.subjects.reduce((n, s) => n + resultTotal(s, student.division), 0);
    const average = result.subjects.length
      ? Math.round((total / result.subjects.length) * 10) / 10
      : 0;
    const psychomotorRows = PSYCHOMOTOR_TRAITS.map(
      (trait) =>
        `<tr><td>${escapeHtml(trait.label)}</td><td>${escapeHtml(result.psychomotor?.[trait.key] || '—')}</td></tr>`,
    ).join('');
    const primarySections = isPrimary
      ? `<div class="section"><h2>Psychomotor Skills</h2>
          <table class="plain"><thead><tr><th>Skill</th><th>Rating</th></tr></thead><tbody>${psychomotorRows}</tbody></table>
        </div>
        <div class="section"><h2>Class Teacher's Remark</h2><p>${escapeHtml(result.teacherRemark || '—')}</p></div>`
      : '';
    win.document.write(`<!doctype html><html><head><meta charset="utf-8" /><title>Report — ${escapeHtml(student.firstName)} ${escapeHtml(student.surname)}</title>
      <style>
        body{font-family:Georgia,serif;padding:36px;color:#111}
        .wrap{max-width:720px;margin:0 auto;border:1px solid #e5e5e5;padding:40px}
        .head{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:4px solid #FED104;padding-bottom:14px}
        h1{font-size:18px;margin:0}
        .sub{font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#B80000;margin-top:3px}
        .meta{font-size:12px;color:#555;margin-top:16px;display:grid;grid-template-columns:1fr 1fr;gap:6px}
        table{width:100%;border-collapse:collapse;margin-top:20px;font-size:13px}
        th{background:#0b0b0f;color:#fff;padding:8px;text-align:left}
        td{border-bottom:1px solid #eee;padding:8px}
        .summary{margin-top:18px;display:flex;gap:24px;font-size:13px}
        .summary strong{font-size:18px;color:#B80000}
        .section{margin-top:20px}
        .section h2{font-size:13px;margin:0 0 6px}
        .section p{margin:0;font-size:13px;line-height:1.6}
        table.plain{font-size:12px;margin-top:8px}
        table.plain th{background:#f3f3f3;color:#111}
        .sign{margin-top:40px;display:flex;justify-content:space-between;font-size:12px}
        .line{border-top:1px solid #333;padding-top:5px;margin-top:36px}
      </style></head><body>
      <div class="wrap">
        <div class="head"><div><h1>${escapeHtml(resultSchoolName(student.division))}</h1><div class="sub">Termly report card</div></div><div style="font-size:12px;color:#555">${escapeHtml(result.session)}<br/>${escapeHtml(result.term)}</div></div>
        <div class="meta">
          <div><strong>Student:</strong> ${escapeHtml(student.firstName)} ${escapeHtml(student.surname)}</div>
          <div><strong>Class:</strong> ${escapeHtml(result.className)}</div>
          <div><strong>Admission no:</strong> ${escapeHtml(student.admissionNo)}</div>
          <div><strong>Division:</strong> ${escapeHtml(divisionName(student.division))}</div>
        </div>
        <table><thead><tr><th>Subject</th>${caHeaders}<th>CA Total</th><th>Exam (${scheme.examMax})</th><th>Total</th><th>Grade</th>${remarkHeader}</tr></thead><tbody>${rows}</tbody></table>
        <p style="margin-top:10px;font-size:11px;color:#666">Assessment structure: ${schemeSummary(scheme)}</p>
        <div class="summary"><span>Total: <strong>${total}</strong> / ${result.subjects.length * (scheme.caTotalMax + scheme.examMax)}</span><span>Average: <strong>${average}%</strong></span></div>
        ${primarySections}
        <div class="sign"><div><div class="line">${sigBlock}Class Teacher</div></div><div><div class="line">Head of School</div></div></div>
      </div>
      <script>window.onload=function(){window.print()}</script>
      </body></html>`);
    win.document.close();
  };

  if (!user) return null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-brand-ink">Results & report cards</h1>
        <p className="mt-1 text-sm text-slate-500">
          Continuous assessment and examination results for {divisionName(activeDivision)} · {activeSession} · {activeTerm}.
        </p>
      </div>

      {isAdmin && (
        <Panel
          title="Active term & section"
          description="Set the active school section and the session/term that results are recorded under. Each section uses its own assessment structure."
        >
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Active section</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DIVISION_OPTIONS.map((division) => {
                  const selected = activeDivision === division;
                  const scheme = resultSchemeForDivision(division);
                  return (
                    <button
                      key={division}
                      type="button"
                      onClick={() => chooseSection(division)}
                      disabled={!canSwitch}
                      aria-pressed={selected}
                      className={cn(
                        'rounded-xl border p-3 text-left transition-colors disabled:cursor-not-allowed',
                        selected
                          ? 'border-brand-red bg-brand-red/5'
                          : 'border-black/10 bg-white hover:border-brand-red/40',
                        !canSwitch && !selected && 'opacity-50',
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-brand-ink">{divisionName(division)}</span>
                        {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-red" />}
                      </span>
                      <span className="mt-1 block text-[10px] leading-4 text-slate-500">{schemeSummary(scheme)}</span>
                    </button>
                  );
                })}
              </div>
              {!canSwitch && (
                <p className="mt-2 text-[11px] text-slate-500">
                  Your account is assigned to {divisionName(activeDivision)}, so the section is fixed.
                </p>
              )}
            </div>

            <form onSubmit={saveActiveTerm} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Active session">
                  <input
                    className={fieldClass}
                    list="result-session-options"
                    value={setupSession}
                    onChange={(e) => setSetupSession(e.target.value)}
                    placeholder="e.g. 2026/2027"
                  />
                  <datalist id="result-session-options">
                    {sessionOptions.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </Field>
                <Field label="Active term">
                  <select className={fieldClass} value={setupTerm} onChange={(e) => setSetupTerm(e.target.value)}>
                    {TERMS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={savingSetup} className="btn-primary !py-2.5 text-[12px]">
                  {savingSetup ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CalendarDays className="h-3.5 w-3.5" />
                  )}
                  {savingSetup ? 'Saving...' : 'Set active term'}
                </button>
                <p className="text-[11px] text-slate-400">
                  Currently active: {activeSession} · {activeTerm}
                </p>
              </div>
            </form>
          </div>
          {setupError && (
            <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
              {setupError}
            </p>
          )}
          {setupMsg && (
            <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-700">
              {setupMsg}
            </p>
          )}
        </Panel>
      )}

      {canEditResults && (
        <Panel
          title="Record / update results"
          description={`Enter CA and exam scores for ${divisionName(activeDivision)} (${schemeSummary(resultSchemeForDivision(activeDivision))}). Teachers can only record for their assigned classes and subjects.`}
        >
          {entryMsg && <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{entryMsg}</div>}
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Class">
              <select className={fieldClass} value={entryClass} onChange={(e)=>{ const v=e.target.value; setEntryClass(v); setEntryStudentId(''); setEntryRows([]); }}>
                <option value="">Select class</option>
                {entryClasses.map((c)=><option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Session">
              <select className={fieldClass} value={entrySession} onChange={(e)=>{ setEntrySession(e.target.value); if(entryStudentId) loadEntryRows(entryStudentId, entryClass, e.target.value, entryTerm); }}>
                {sessionOptions.map((s)=><option key={s} value={s}>{s}{s === activeSession ? ' (active)' : ''}</option>)}
              </select>
            </Field>
            <Field label="Term">
              <select className={fieldClass} value={entryTerm} onChange={(e)=>{ setEntryTerm(e.target.value); if(entryStudentId) loadEntryRows(entryStudentId, entryClass, entrySession, e.target.value); }}>
                {TERMS.map((t)=><option key={t} value={t}>{t}{t === activeTerm ? ' (active)' : ''}</option>)}
              </select>
            </Field>
            <Field label="Student">
              <select className={fieldClass} value={entryStudentId} onChange={(e)=>{ const v=e.target.value; setEntryStudentId(v); if(v) loadEntryRows(v, entryClass, entrySession, entryTerm); }}>
                <option value="">Select student</option>
                {entryStudents.map((s)=><option key={s.id} value={s.id}>{fullName(s)} ({s.admissionNo})</option>)}
              </select>
            </Field>
          </div>

          <p className="mt-3 text-[11px] text-slate-500">
            Active period: <span className="font-semibold text-brand-ink">{activeSession} · {activeTerm}</span>
            {' · '}Structure for {entryStudent ? fullName(entryStudent) : divisionName(activeDivision)}:{' '}
            <span className="font-semibold text-brand-ink">{schemeSummary(entryScheme)}</span>
          </p>

          {entryStudentId && (
            <div className="mt-4">
              {entryError && (
                <p role="alert" className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
                  {entryError}
                </p>
              )}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead className="bg-slate-50">
                    <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="px-3 py-2">Subject</th>
                      {entryColumns.map((col) => (
                        <th key={col.key} className="px-3 py-2">{col.label}</th>
                      ))}
                      <th className="px-3 py-2">Total</th>
                      {!entryIsPrimary && <th className="px-3 py-2">Teacher&apos;s Remark</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {entryRows.map((row, idx) => {
                      const caTotal = (entryScheme.caCount === 3 ? Number(row.ca3) || 0 : 0) + (Number(row.ca1) || 0) + (Number(row.ca2) || 0);
                      const total = caTotal + (Number(row.exam) || 0);
                      return (
                        <tr key={row.subject} className="border-t border-black/5">
                          <td className="px-3 py-2 font-medium text-brand-ink">{row.subject}</td>
                          {entryColumns.map((col) => (
                            <td key={col.key} className="px-3 py-2">
                              <input
                                type="number"
                                min={0}
                                max={col.max}
                                step="any"
                                aria-label={`${row.subject} ${col.label}`}
                                className={fieldClass + ' !py-2'}
                                value={row[col.key]}
                                onChange={(e)=>{
                                  const value = e.target.value;
                                  setEntryRows((prev)=>prev.map((r,i)=> i===idx ? { ...r, [col.key]: value } : r));
                                }}
                                onBlur={(e)=>{
                                  const value = clampScoreInput(e.target.value, col.max);
                                  setEntryRows((prev)=>prev.map((r,i)=> i===idx ? { ...r, [col.key]: value } : r));
                                }}
                              />
                            </td>
                          ))}
                          <td className="px-3 py-2 font-bold text-brand-ink">{total}</td>
                          {!entryIsPrimary && (
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                aria-label={`${row.subject} Teacher's Remark`}
                                className={fieldClass + ' !py-2 min-w-[180px]'}
                                placeholder="Subject teacher's remark"
                                value={row.remark}
                                onChange={(e)=>{
                                  const value = e.target.value;
                                  setEntryRows((prev)=>prev.map((r,i)=> i===idx ? { ...r, remark: value } : r));
                                }}
                              />
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {entryIsPrimary && entryCanEditPrimaryExtras && (
                <div className="mt-4 rounded-xl border border-black/5 bg-slate-50/70 p-4">
                  <p className="text-xs font-bold text-brand-ink">Class teacher&apos;s remark &amp; psychomotor</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Required on Tresure-Gold Kiddies Academy report sheets. Psychomotor ratings are completed by the class teacher.
                  </p>
                  <div className="mt-3">
                    <Field label="Class Teacher's Remark">
                      <textarea
                        aria-label="Class Teacher's Remark"
                        className={fieldClass + ' min-h-[80px]'}
                        placeholder="Write the class teacher's remark for this pupil this term"
                        value={entryTeacherRemark}
                        onChange={(e) => setEntryTeacherRemark(e.target.value)}
                      />
                    </Field>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {PSYCHOMOTOR_TRAITS.map((trait) => (
                      <Field key={trait.key} label={trait.label}>
                        <select
                          aria-label={`Psychomotor ${trait.label}`}
                          className={fieldClass}
                          value={entryPsychomotor[trait.key] ?? ''}
                          onChange={(e) =>
                            setEntryPsychomotor((prev) => ({ ...prev, [trait.key]: e.target.value }))
                          }
                        >
                          <option value="">Select rating</option>
                          {PSYCHOMOTOR_RATINGS.map((rating) => (
                            <option key={rating} value={rating}>{rating}</option>
                          ))}
                        </select>
                      </Field>
                    ))}
                  </div>
                </div>
              )}
              {entryIsPrimary && !entryCanEditPrimaryExtras && (
                <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
                  Only the assigned class teacher or an administrator can enter the class teacher&apos;s remark and psychomotor ratings for this Tresure-Gold Kiddies Academy class.
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="btn-primary !py-2.5 text-[12px]"
                  onClick={() => {
                    const student = students.find((x)=>x.id===entryStudentId);
                    if(!student) return;
                    setEntryMsg('');
                    if (entryIsPrimary) {
                      if (!entryCanEditPrimaryExtras) {
                        setEntryError('Only the assigned class teacher or an administrator can complete the class teacher\'s remark and psychomotor ratings.');
                        return;
                      }
                      if (!entryTeacherRemark.trim()) {
                        setEntryError('Enter the class teacher\'s remark before saving this result.');
                        return;
                      }
                      if (!psychomotorComplete(entryPsychomotor)) {
                        setEntryError('Select a psychomotor rating for every skill before saving this result.');
                        return;
                      }
                    } else {
                      const missingRemarks = entryRows.filter((r) => !r.remark.trim()).map((r) => r.subject);
                      if (missingRemarks.length > 0) {
                        setEntryError(`Enter the subject teacher's remark for: ${missingRemarks.join(', ')}.`);
                        return;
                      }
                    }
                    setEntryError('');
                    upsertTermResult({
                      studentId: student.id,
                      session: entrySession,
                      term: entryTerm,
                      className: entryClass || student.className,
                      subjects: entryRows.map((r)=>({
                        subject: r.subject,
                        ca1: Number(r.ca1 || 0),
                        ca2: Number(r.ca2 || 0),
                        ...(entryScheme.caCount === 3 ? { ca3: Number(r.ca3 || 0) } : {}),
                        exam: Number(r.exam || 0),
                        ...(r.remark.trim() ? { remark: r.remark.trim() } : {}),
                      })),
                      ...(entryIsPrimary
                        ? {
                            teacherRemark: entryTeacherRemark.trim(),
                            psychomotor: Object.fromEntries(
                              PSYCHOMOTOR_TRAITS.map((trait) => [trait.key, entryPsychomotor[trait.key] ?? '']),
                            ),
                          }
                        : {}),
                      published: true,
                    });
                    setEntryMsg('Result saved/updated for ' + fullName(student) + ' (' + entrySession + ' - ' + entryTerm + ').');
                    window.setTimeout(()=>setEntryMsg(''), 4000);
                  }}
                >
                  <Save className="h-3.5 w-3.5" /> Save / Update result
                </button>
                <p className="text-[11px] text-slate-400">
                  Scores are clamped: {Array.from({ length: entryScheme.caCount }, (_, i) => `CA${i + 1}`).join(', ')} (0–{entryScheme.caMax}), Exam (0–{entryScheme.examMax}).
                  {entryIsPrimary ? ' Class teacher\'s remark and all psychomotor ratings are required.' : " Subject teacher's remark is required for each subject."}
                </p>
              </div>
            </div>
          )}
        </Panel>
      )}

      {isFamily ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-3">
            {scopedStudents.map((s) => {
              const result = resultForStudent(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setFamilyChildId(s.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors',
                    (familyChild?.id ?? scopedStudents[0]?.id) === s.id
                      ? 'border-brand-red bg-brand-red/5'
                      : 'border-black/5 bg-white hover:border-brand-red/30',
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gold/20 text-xs font-extrabold text-brand-gold-dark">
                      {s.firstName[0]}{s.surname[0]}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-brand-ink">{fullName(s)}</p>
                      <p className="text-[11px] text-slate-400">{s.className} · {divisionName(s.division)}</p>
                    </div>
                  </div>
                  <Badge tone={result ? 'emerald' : 'slate'}>{result ? 'Published' : 'Pending'}</Badge>
                </button>
              );
            })}
          </div>

          {familyChild ? (
            activeResult && !canViewFamilyResult ? (
              <div className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
                <p className="text-sm font-bold text-amber-900">Result access is locked</p>
                <p className="mt-2 text-sm text-amber-800">A required fee payment percentage has not been met. Required paid: <span className="font-semibold">{naira(familyGate.requiredAmount ?? 0)}</span>. Shortfall: <span className="font-semibold">{naira(familyGate.shortfall)}</span>.</p>
                {familyGate.gatedCategoryNames.length > 0 && <p className="mt-2 text-[11px] text-amber-700">Gate: {familyGate.gatedCategoryNames.join(', ')}</p>}
                <p className="mt-3 text-[11px] text-amber-700">Please complete the required payment, then contact the bursary/school office if access does not update.</p>
              </div>
            ) : activeResult ? (
              <ResultCard student={familyChild} result={activeResult} onPrint={() => printReport(familyChild, activeResult)} />
            ) : (
              <Panel title="Results">
                <EmptyState icon="Award" title="Results not yet published" description={`No report card has been released for ${activeSession} · ${activeTerm} yet. It will appear here as soon as the results are published.`} />
              </Panel>
            )
          ) : (
            <Panel title="Results">
              <EmptyState title="No linked students" description="Please contact the school office if you believe this is an error." />
            </Panel>
          )}
        </div>
      ) : (
        <Panel bodyClassName="p-0">
          <div className="border-b border-black/5 p-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student or class" className={`${fieldClass} pl-10`} />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-slate-50">
                <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Division</th>
                  <th className="px-4 py-3">{activeTerm} · {activeSession}</th>
                  <th className="px-4 py-3 text-right">Report</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => {
                  const result = resultForStudent(s.id);
                  return (
                    <tr key={s.id} className="border-t border-black/5 hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <span className="font-bold text-brand-ink">{fullName(s)}</span>
                        <span className="block font-mono text-[10px] text-slate-400">{s.admissionNo}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{s.className}</td>
                      <td className="px-4 py-3 text-slate-500">{divisionName(s.division)}</td>
                      <td className="px-4 py-3"><Badge tone={result ? 'emerald' : 'slate'}>{result ? 'Published' : 'Not published'}</Badge></td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" disabled={!result} onClick={() => setSelectedId(s.id)} className="rounded-lg border border-black/10 px-3 py-1.5 text-[11px] font-bold text-brand-ink hover:border-brand-red/40 hover:text-brand-red disabled:cursor-not-allowed disabled:opacity-40">
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-400">No students found.</td></tr>}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Modal open={!isFamily && !!selectedId} onClose={() => setSelectedId(null)} title={modalStudent ? `Report — ${fullName(modalStudent)}` : ''} wide>
        {modalStudent && activeResult && !canViewModalResult ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
            <p className="text-sm font-bold text-amber-900">Result access is locked</p>
            <p className="mt-2 text-sm text-amber-800">Required paid: <span className="font-semibold">{naira(modalGate.requiredAmount ?? 0)}</span>. Shortfall: <span className="font-semibold">{naira(modalGate.shortfall)}</span>.</p>
            {modalGate.gatedCategoryNames.length > 0 && <p className="mt-2 text-[11px] text-amber-700">Gate: {modalGate.gatedCategoryNames.join(', ')}</p>}
          </div>
        ) : modalStudent && activeResult ? (
          <ResultCard student={modalStudent} result={activeResult} onPrint={() => printReport(modalStudent, activeResult)} compact />
        ) : (
          <EmptyState icon="Award" title="No result found" description="No result has been recorded for this student yet." />
        )}
      </Modal>
    </div>
  );
}

function ResultCard({
  student,
  result,
  onPrint,
  compact,
}: {
  student: Student;
  result: TermResult;
  onPrint: () => void;
  compact?: boolean;
}) {
  const scheme = resultSchemeForDivision(student.division);
  const isPrimary = student.division !== 'HIGH_SCHOOL';
  const rows = result.subjects.map((s) => {
    const ca = resultCAScore(s, student.division);
    const total = resultTotal(s, student.division);
    return { ...s, ca, total, ...gradeFor(total) };
  });
  const total = rows.reduce((n, r) => n + r.total, 0);
  const average = rows.length ? Math.round((total / rows.length) * 10) / 10 : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-ink p-5 text-white">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-brand-gold">{resultSchoolName(student.division)} · {result.session} · {result.term}</p>
          <p className="mt-1 font-display text-xl font-bold text-white">{fullName(student)}</p>
          <p className="text-xs text-white/60">{result.className} · {divisionName(student.division)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/50">Average</p>
          <p className="font-display text-3xl font-bold text-brand-gold">{average}%</p>
        </div>
      </div>


      <div className="overflow-x-auto rounded-xl border border-black/5">
        <table className="w-full min-w-[540px] text-left text-xs">
          <thead className="bg-slate-50">
            <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <th className="px-4 py-2.5">Subject</th>
              {Array.from({ length: scheme.caCount }, (_, i) => (
                <th key={i} className="px-2 py-2.5">CA{i + 1} ({scheme.caMax})</th>
              ))}
              <th className="px-2 py-2.5">CA</th>
              <th className="px-2 py-2.5">Exam ({scheme.examMax})</th>
              <th className="px-2 py-2.5">Total</th>
              <th className={`px-4 py-2.5 ${isPrimary ? 'text-right' : 'text-left'}`}>Grade</th>
              {!isPrimary && <th className="px-4 py-2.5">Teacher&apos;s Remark</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.subject} className="border-t border-black/5">
                <td className="px-4 py-2.5 font-medium text-brand-ink">{r.subject}</td>
                {Array.from({ length: scheme.caCount }, (_, i) => (
                  <td key={i} className="px-2 py-2.5 text-slate-500">
                    {(i === 0 ? r.ca1 : i === 1 ? r.ca2 : r.ca3) ?? '-'}
                  </td>
                ))}
                <td className="px-2 py-2.5 text-slate-500">{r.ca}</td>
                <td className="px-2 py-2.5 text-slate-500">{r.exam}</td>
                <td className="px-2 py-2.5 font-bold text-brand-ink">{r.total}</td>
                <td className={`px-4 py-2.5 ${isPrimary ? 'text-right' : ''}`}><Badge tone={r.tone}>{r.grade}</Badge></td>
                {!isPrimary && <td className="px-4 py-2.5 text-slate-500">{r.remark || '—'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-slate-400">Assessment structure: {schemeSummary(scheme)}</p>

      {isPrimary && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-black/5 bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Psychomotor Skills</p>
            <dl className="mt-2 space-y-1.5">
              {PSYCHOMOTOR_TRAITS.map((trait) => (
                <div key={trait.key} className="flex items-center justify-between gap-3 text-xs">
                  <dt className="text-slate-500">{trait.label}</dt>
                  <dd className="font-semibold text-brand-ink">{result.psychomotor?.[trait.key] || '—'}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="rounded-xl border border-black/5 bg-white p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Class Teacher&apos;s Remark</p>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-600">
              {result.teacherRemark || '—'}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[11px] text-slate-400">
          <Award className="h-4 w-4 text-brand-gold-dark" /> Results are provisional until approved by the Head of School.
        </p>
        <button type="button" onClick={onPrint} className="btn-outline !py-2 text-[12px]">
          <Printer className="h-3.5 w-3.5" /> Print report card
        </button>
      </div>

      {compact && <div className="h-1" />}
    </div>
  );
}
