import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, ShieldCheck } from 'lucide-react';
import { Logo } from '@/portal/components/brand/Logo';
import { ChangePasswordForm } from '@/portal/components/portal/ChangePasswordForm';
import { useAuthStore, ROLE_LABELS } from '@/portal/store/useAuthStore';

export default function ForcePasswordChange() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  if (!user) return null;

  const forced = Boolean(user.mustChangePassword);
  const identity = user.username ?? user.email;

  const handleSignOut = () => {
    logout();
    navigate('/portal/login', { replace: true });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-ink px-4 py-10">
      <div className="absolute inset-0 crest-grid opacity-40" />
      <div className="absolute -right-24 top-1/4 h-72 w-72 rounded-full bg-brand-red/25 blur-3xl" />
      <div className="absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-brand-gold/20 blur-3xl" />

      <div className="relative w-full max-w-lg rounded-3xl border border-white/10 bg-white p-6 shadow-2xl sm:p-8">
        <Logo showText />

        <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-brand-gold/40 bg-brand-gold/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-gold-dark">
          <ShieldCheck className="h-3.5 w-3.5" /> Account security
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-brand-ink sm:text-3xl">
          {forced ? 'Choose your own password' : 'Change password'}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {forced
            ? 'Your account is still using the temporary password issued by the school. Set a private password now to continue.'
            : 'Update the password you use to sign in to the Treasure-Gold portal.'}
        </p>

        <div className="mt-5 rounded-xl border border-brand-gold/20 bg-brand-cream/40 px-4 py-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Signed in as</p>
          <p className="mt-1 break-all text-sm font-bold text-brand-ink">{identity}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {user.name} · {ROLE_LABELS[user.role]}
          </p>
        </div>

        <div className="mt-6">
          <ChangePasswordForm forced={forced} onSuccess={() => navigate('/portal', { replace: true })} />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-black/5 pt-4">
          {forced ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 text-xs font-semibold text-brand-red hover:underline"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          ) : (
            <Link to="/portal" className="inline-flex items-center gap-2 text-xs font-semibold text-brand-red hover:underline">
              <ArrowLeft className="h-4 w-4" /> Back to portal
            </Link>
          )}
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Treasure-Gold secure portal
          </span>
        </div>
      </div>
    </div>
  );
}
