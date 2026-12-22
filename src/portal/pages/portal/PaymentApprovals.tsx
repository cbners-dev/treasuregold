import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Loader2,
  Paperclip,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useAuthStore, type Role } from '@/portal/store/useAuthStore';
import {
  divisionName,
  fullName,
  naira,
  useDataStore,
  type PaymentApproval,
  type PaymentApprovalSlot,
} from '@/portal/store/useDataStore';
import { Badge, EmptyState, Field, Modal, Panel, fieldClass } from '@/portal/components/portal/ui';
import { PaymentSuccessOverlay, type PaymentSuccessState } from '@/portal/components/portal/PaymentSuccessOverlay';
import { useActiveDivision } from '@/portal/lib/division';
import { flushDataNow, refreshData } from '@/portal/lib/dataSync';
import { openPaymentEvidence } from '@/portal/lib/paymentEvidence';
import { supabase } from '@/portal/lib/supabase';

type Tab = 'pending' | 'approved' | 'rejected' | 'all';

const STAFF_SIGNOFF_ROLES: Role[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'ADMIN_PRIMARY',
  'ADMIN_SECONDARY',
  'REGISTRAR',
  'TEACHER',
];

function formatWhen(value?: string) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function PaymentApprovalsPage() {
  const user = useAuthStore((s) => s.user);
  const { division: activeDivision } = useActiveDivision();
  const { paymentApprovals, students, signPaymentApproval, rejectPaymentApproval } = useDataStore();
  const [tab, setTab] = useState<Tab>('pending');
  const [q, setQ] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [success, setSuccess] = useState<PaymentSuccessState | null>(null);
  const [rejecting, setRejecting] = useState<PaymentApproval | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectBusy, setRejectBusy] = useState(false);

  const divisionApprovals = useMemo(
    () => paymentApprovals.filter((a) => a.division === activeDivision),
    [paymentApprovals, activeDivision],
  );

  const counts = useMemo(
    () => ({
      pending: divisionApprovals.filter((a) => a.status === 'Pending').length,
      approved: divisionApprovals.filter((a) => a.status === 'Approved').length,
      rejected: divisionApprovals.filter((a) => a.status === 'Rejected').length,
      all: divisionApprovals.length,
    }),
    [divisionApprovals],
  );

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return divisionApprovals
      .filter((a) => (tab === 'all' ? true : a.status.toLowerCase() === tab))
      .filter((a) => {
        if (!needle) return true;
        return `${a.studentName} ${a.className} ${a.reference} ${a.submittedBy} ${a.method}`
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1));
  }, [divisionApprovals, tab, q]);

  const isAccountant = user?.role === 'ACCOUNTANT';
  const isConcernedStaff = Boolean(user && STAFF_SIGNOFF_ROLES.includes(user.role));

  const approve = async (approval: PaymentApproval, slot: PaymentApprovalSlot) => {
    if (!user) return;
    setBusyId(approval.id);
    setActionError(null);
    setNotice(null);
    try {
      const result = signPaymentApproval(approval.id, slot, {
        name: user.name,
        email: user.email,
        role: user.role,
        division: user.division,
      });
      if (!result.ok) {
        setActionError(result.error ?? 'Could not save the approval.');
        return;
      }
      const ok = await flushDataNow();
      if (supabase) await refreshData(user.id);
      if (!ok) {
        setActionError(
          'The approval was saved on this device, but the cloud write failed. It will retry automatically.',
        );
        return;
      }
      if (result.completed) {
        setSuccess({
          title: 'Payment approved & recorded',
          amount: approval.amount,
          reference: approval.reference,
          message: `${approval.studentName}: ${approval.method.toLowerCase()} payment of ${naira(approval.amount)} has been added to payments and the fee balance. Daily collection records are updated.`,
          detail: 'Refreshing the portal to load the approved payment and collection records…',
        });
        return;
      }
      setNotice(
        slot === 'accountant'
          ? `Accountant approval saved for ${approval.studentName}. Awaiting concerned-staff sign-off.`
          : `Concerned-staff approval saved for ${approval.studentName}. Awaiting accountant sign-off.`,
      );
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not record the approval.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !rejecting) return;
    setRejectBusy(true);
    setActionError(null);
    try {
      const result = rejectPaymentApproval(
        rejecting.id,
        { name: user.name, email: user.email, role: user.role, division: user.division },
        rejectReason,
      );
      if (!result.ok) {
        setActionError(result.error ?? 'Could not reject the payment request.');
        return;
      }
      const ok = await flushDataNow();
      if (supabase) await refreshData(user.id);
      if (!ok) {
        setActionError('The rejection was saved on this device, but the cloud write failed. It will retry automatically.');
        return;
      }
      setNotice(`Request ${rejecting.reference} rejected. No payment was added to the ledger or fee balance.`);
      setRejecting(null);
      setRejectReason('');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not reject the payment request.');
    } finally {
      setRejectBusy(false);
    }
  };

  const openEvidence = async (approval: PaymentApproval) => {
    if (!approval.evidencePath) return;
    setEvidenceError(null);
    try {
      await openPaymentEvidence(approval.evidencePath);
    } catch (error) {
      setEvidenceError(error instanceof Error ? error.message : 'Could not open the payment evidence.');
    }
  };

  if (!user) return null;

  const tabs: Array<{ key: Tab; label: string; count: number }> = [
    { key: 'pending', label: 'Pending', count: counts.pending },
    { key: 'approved', label: 'Approved', count: counts.approved },
    { key: 'rejected', label: 'Rejected', count: counts.rejected },
    { key: 'all', label: 'All', count: counts.all },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-ink">Payment approvals</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Manual cash and bank-transfer fee requests from families need both the accountant and concerned staff
            sign-off before a payment is added to the ledger, fee balance and daily collection records.
          </p>
        </div>
        <Badge tone="gold">{divisionName(activeDivision)}</Badge>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-2xl border border-amber-100 bg-amber-50/70 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
            <Clock className="h-3.5 w-3.5" /> Awaiting approval
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-brand-ink">{counts.pending}</p>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Approved &amp; recorded
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-brand-ink">{counts.approved}</p>
        </div>
        <div className="rounded-2xl border border-rose-100 bg-rose-50/70 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-700">
            <XCircle className="h-3.5 w-3.5" /> Rejected
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-brand-ink">{counts.rejected}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-sky-100 bg-sky-50/70 px-4 py-3 text-[11px] leading-5 text-sky-900">
        {isAccountant ? (
          <p className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
            <span>
              <strong>Accountant / bursar view:</strong> review the attached evidence and give finance approval.
              A concerned staff member (class teacher, registrar or school admin) must also approve before the
              payment is posted.
            </span>
          </p>
        ) : isConcernedStaff ? (
          <p className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
            <span>
              <strong>Concerned staff view:</strong> confirm the pupil and the attached evidence, then give staff
              approval. The accountant / bursar must also approve before the payment is posted.
            </span>
          </p>
        ) : (
          <p>Your role can view requests but cannot approve or reject them.</p>
        )}
      </div>

      {notice && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[12px] text-emerald-800" role="status">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{notice}</p>
        </div>
      )}
      {actionError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-[12px] text-red-700" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{actionError}</p>
        </div>
      )}
      {evidenceError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-[12px] text-red-700" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{evidenceError}</p>
        </div>
      )}

      <Panel bodyClassName="p-0">
        <div className="flex flex-col gap-3 border-b border-black/5 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-bold transition-colors ${
                  tab === item.key
                    ? 'bg-brand-ink text-white'
                    : 'border border-black/10 bg-white text-slate-600 hover:border-brand-red/30 hover:text-brand-ink'
                }`}
              >
                {item.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                    tab === item.key ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            ))}
          </div>
          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search pupil, reference or submitter"
              className={`${fieldClass} pl-10`}
            />
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon="ClipboardCheck"
              title={tab === 'pending' ? 'No payment requests waiting' : 'No payment requests here'}
              description={
                tab === 'pending'
                  ? 'When a parent or student submits a cash or bank-transfer payment request with evidence, it will appear here for accountant and staff approval.'
                  : 'Try another status tab or clear the search.'
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-black/5">
            {rows.map((approval) => {
              const student = students.find((s) => s.id === approval.studentId);
              const isBusy = busyId === approval.id;
              const statusTone = approval.status === 'Approved' ? 'emerald' : approval.status === 'Rejected' ? 'rose' : 'amber';
              const canApproveAccountant =
                isAccountant && !approval.accountantApprovedAt && approval.status === 'Pending';
              const canApproveStaff =
                isConcernedStaff && !approval.staffApprovedAt && approval.status === 'Pending';
              const canReject =
                approval.status === 'Pending' && (isAccountant || isConcernedStaff);
              return (
                <div key={approval.id} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-brand-ink">{approval.studentName}</h2>
                        <Badge tone={statusTone}>
                          {approval.status === 'Pending' ? 'Awaiting approval' : approval.status}
                        </Badge>
                        <span className="text-[11px] text-slate-500">
                          {approval.className}
                          {student ? ` · ${student.admissionNo}` : ''}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        <strong className="text-brand-ink">{naira(approval.amount)}</strong> · {approval.method} ·{' '}
                        {approval.term} · {divisionName(approval.division)}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-slate-400">
                        Ref: {approval.reference} · Submitted by {approval.submittedBy}
                        {approval.submittedByRole ? ` (${approval.submittedByRole.replace('_', ' ')})` : ''} on{' '}
                        {formatWhen(approval.submittedAt)}
                      </p>
                      {approval.note && (
                        <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                          Note from submitter: {approval.note}
                        </p>
                      )}
                      {approval.evidencePath && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <Paperclip className="h-3.5 w-3.5" />
                          <span>Evidence: {approval.evidenceName || 'Attached file'}</span>
                          <button
                            type="button"
                            onClick={() => void openEvidence(approval)}
                            className="rounded-lg border border-black/10 px-2 py-1 text-[10px] font-bold text-brand-ink hover:border-brand-red/40 hover:text-brand-red"
                          >
                            Open evidence
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-display text-lg font-bold text-brand-ink">{naira(approval.amount)}</p>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    <div
                      className={`rounded-xl border px-3 py-2.5 ${
                        approval.accountantApprovedAt
                          ? 'border-emerald-200 bg-emerald-50/70'
                          : 'border-amber-200 bg-amber-50/60'
                      }`}
                    >
                      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {approval.accountantApprovedAt ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 text-amber-600" />
                        )}
                        Accountant / bursar sign-off
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-brand-ink">
                        {approval.accountantApprovedAt
                          ? `${approval.accountantApprovedBy ?? 'Accountant'} · ${formatWhen(approval.accountantApprovedAt)}`
                          : 'Awaiting approval'}
                      </p>
                    </div>
                    <div
                      className={`rounded-xl border px-3 py-2.5 ${
                        approval.staffApprovedAt
                          ? 'border-emerald-200 bg-emerald-50/70'
                          : 'border-amber-200 bg-amber-50/60'
                      }`}
                    >
                      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {approval.staffApprovedAt ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 text-amber-600" />
                        )}
                        Concerned staff sign-off
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-brand-ink">
                        {approval.staffApprovedAt
                          ? `${approval.staffApprovedBy ?? 'Staff'}${approval.staffApprovedRole ? ` (${approval.staffApprovedRole.replace('_', ' ')})` : ''} · ${formatWhen(approval.staffApprovedAt)}`
                          : 'Awaiting approval'}
                      </p>
                    </div>
                  </div>

                  {approval.status === 'Pending' && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {canApproveAccountant && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void approve(approval, 'accountant')}
                          className="btn-primary !py-2.5 text-[12px] disabled:opacity-60"
                        >
                          {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                          Approve as accountant
                        </button>
                      )}
                      {canApproveStaff && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void approve(approval, 'staff')}
                          className="btn-primary !py-2.5 text-[12px] disabled:opacity-60"
                        >
                          {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardCheck className="h-4 w-4" />}
                          Approve as concerned staff
                        </button>
                      )}
                      {canReject && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRejecting(approval);
                            setRejectReason('');
                            setActionError(null);
                          }}
                          className="btn-outline !py-2.5 text-[12px] text-rose-700 disabled:opacity-60"
                        >
                          <XCircle className="h-4 w-4" /> Reject request
                        </button>
                      )}
                      {!canApproveAccountant && !canApproveStaff && !canReject && (
                        <p className="text-[11px] text-slate-400">
                          Your role can view this request but cannot sign it.
                        </p>
                      )}
                      {isAccountant && approval.accountantApprovedAt && !approval.staffApprovedAt && (
                        <p className="text-[11px] text-slate-500">
                          Accountant sign-off saved. Waiting for concerned staff approval.
                        </p>
                      )}
                      {isConcernedStaff && approval.staffApprovedAt && !approval.accountantApprovedAt && (
                        <p className="text-[11px] text-slate-500">
                          Staff sign-off saved. Waiting for accountant approval.
                        </p>
                      )}
                    </div>
                  )}

                  {approval.status === 'Rejected' && (
                    <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
                      Rejected by {approval.rejectedBy ?? 'school office'} on {formatWhen(approval.rejectedAt)}
                      {approval.rejectionReason ? `: ${approval.rejectionReason}` : ''}. No payment was added to the
                      ledger or balance.
                    </p>
                  )}
                  {approval.status === 'Approved' && (
                    <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] text-emerald-700">
                      Approved and added to payments on {formatWhen(approval.reviewedAt)}
                      {approval.paymentReference ? ` · Reference ${approval.paymentReference}` : ''}. The fee
                      balance and daily collection records now include this payment.
                      {student ? ` Updated balance: ${naira(Math.max(0, student.feesTotal - student.feesPaid))} outstanding.` : ''}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <Modal
        open={!!rejecting}
        onClose={() => {
          if (!rejectBusy) setRejecting(null);
        }}
        title="Reject payment request"
        description={rejecting ? `${fullName({ firstName: rejecting.studentName.split(' ')[0], surname: rejecting.studentName.split(' ').slice(1).join(' ') })} · ${naira(rejecting.amount)} · ${rejecting.reference}` : undefined}
      >
        {rejecting && (
          <form onSubmit={confirmReject} className="space-y-4">
            <Field label="Reason for rejection (optional)" hint="The family will see this on their Fees & payments page.">
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={3}
                maxLength={300}
                className={fieldClass}
                placeholder="e.g. Evidence is not legible or the transfer was not received."
              />
            </Field>
            {actionError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-[11px] leading-5 text-red-700" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{actionError}</p>
              </div>
            )}
            <div className="flex justify-end gap-2 border-t border-black/5 pt-4">
              <button
                type="button"
                onClick={() => setRejecting(null)}
                disabled={rejectBusy}
                className="btn-outline !py-2.5 text-[13px] disabled:opacity-60"
              >
                Cancel
              </button>
              <button type="submit" disabled={rejectBusy} className="btn-primary !py-2.5 text-[13px] disabled:opacity-60">
                {rejectBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                {rejectBusy ? 'Rejecting…' : 'Reject request'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <PaymentSuccessOverlay success={success} />
    </div>
  );
}
