import { useState } from 'react';
import { AlertCircle, CheckCircle, KeyRound, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/portal/store/useAuthStore';
import { Field, fieldClass } from '@/portal/components/portal/ui';

export function ChangePasswordForm({
  forced = false,
  onSuccess,
}: {
  forced?: boolean;
  onSuccess?: () => void;
}) {
  const changePassword = useAuthStore((s) => s.changePassword);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);

    if (newPassword.length < 8) {
      setError('Your new password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Choose a password that is different from your current password.');
      return;
    }

    setSubmitting(true);
    const result = await changePassword(currentPassword, newPassword);
    setSubmitting(false);
    if (!result.success) {
      setError(result.error ?? 'Could not change your password. Please try again.');
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSaved(true);
    onSuccess?.();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {forced && (
        <p className="rounded-xl border border-brand-gold/25 bg-brand-cream/50 px-3.5 py-2.5 text-xs leading-5 text-slate-600">
          You signed in with a temporary password. Choose a private password to continue to the portal.
        </p>
      )}

      <Field label={forced ? 'Temporary / current password' : 'Current password'} required>
        <input
          type={showPasswords ? 'text' : 'password'}
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className={fieldClass}
          autoComplete="current-password"
          required
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New password" hint="At least 8 characters." required>
          <input
            type={showPasswords ? 'text' : 'password'}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={fieldClass}
            autoComplete="new-password"
            required
          />
        </Field>
        <Field label="Confirm new password" required>
          <input
            type={showPasswords ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={fieldClass}
            autoComplete="new-password"
            required
          />
        </Field>
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-500">
        <input
          type="checkbox"
          checked={showPasswords}
          onChange={(e) => setShowPasswords(e.target.checked)}
          className="h-4 w-4 rounded border-black/15 text-brand-red focus:ring-brand-red/30"
        />
        Show passwords
      </label>

      {error && (
        <p className="flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700" role="alert">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      )}
      {saved && (
        <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
          <CheckCircle className="h-4 w-4 shrink-0" /> Password updated successfully.
        </p>
      )}

      <div className={forced ? '' : 'flex justify-end border-t border-black/5 pt-4'}>
        <button type="submit" disabled={submitting} className="btn-primary w-full !py-2.5 text-[13px] disabled:opacity-60 sm:w-auto">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          {submitting ? 'Saving...' : forced ? 'Save new password' : 'Change password'}
        </button>
      </div>
    </form>
  );
}
