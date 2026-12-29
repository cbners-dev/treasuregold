import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  MailCheck,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Logo } from '@/portal/components/brand/Logo';
import { ThemeToggle } from '@/portal/components/ui/ThemeToggle';
import { Field, fieldClass } from '@/portal/components/portal/ui';
import { useAuthStore } from '@/portal/store/useAuthStore';
import {
  registerTeacher,
  resendTeacherVerification,
  verifyTeacherToken,
  type TeacherDivision,
} from '@/portal/lib/teacherRegistration';

type Mode = 'register' | 'verify';
type Notice = { tone: 'success' | 'info' | 'error'; text: string };

const DIVISIONS: Array<{ value: TeacherDivision; label: string }> = [
  { value: 'NURSERY_PRIMARY', label: 'Nursery & Primary' },
  { value: 'HIGH_SCHOOL', label: 'International High School' },
];

function NoticeBox({ notice }: { notice: Notice }) {
  if (notice.tone === 'error') {
    return (
      <p
        role="alert"
        className="flex items-start gap-2 rounded-xl bg-brand-red/5 px-3.5 py-2.5 text-xs font-medium leading-5 text-brand-red ring-1 ring-inset ring-brand-red/15"
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{notice.text}</span>
      </p>
    );
  }
  if (notice.tone === 'success') {
    return (
      <p className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium leading-5 text-emerald-800">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{notice.text}</span>
      </p>
    );
  }
  return (
    <p className="flex items-start gap-2 rounded-xl border border-brand-gold/25 bg-brand-cream/50 px-3.5 py-2.5 text-xs leading-5 text-slate-600">
      <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold-dark" />
      <span>{notice.text}</span>
    </p>
  );
}

export default function TeacherRegister({ initialMode = 'register' }: { initialMode?: Mode }) {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuthStore();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [division, setDivision] = useState<TeacherDivision | ''>('');
  const [title, setTitle] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [registering, setRegistering] = useState(false);

  const [verifyEmail, setVerifyEmail] = useState('');
  const [token, setToken] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setNotice(null);
  }, [initialMode]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setNotice(null);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) {
      setNotice({ tone: 'error', text: 'Enter your full name as it should appear on your teacher record.' });
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setNotice({ tone: 'error', text: 'Enter a valid email address. Your verification token will be sent there.' });
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      setNotice({ tone: 'error', text: 'Enter a valid phone number so the school can reach you.' });
      return;
    }
    if (!division) {
      setNotice({ tone: 'error', text: 'Choose the school division you teach in.' });
      return;
    }
    if (password.length < 8) {
      setNotice({ tone: 'error', text: 'Your password must be at least 8 characters long.' });
      return;
    }
    if (password !== confirmPassword) {
      setNotice({ tone: 'error', text: 'The passwords do not match.' });
      return;
    }

    setRegistering(true);
    const result = await registerTeacher({
      name: cleanName,
      email: cleanEmail,
      phone: phone.trim(),
      division,
      title: title.trim(),
      password,
    });
    setRegistering(false);
    if (!result.success) {
      setNotice({ tone: 'error', text: result.error ?? 'Could not create your account. Please try again.' });
      return;
    }

    setVerifyEmail(cleanEmail);
    setToken('');
    setPassword('');
    setConfirmPassword('');
    setMode('verify');
    setNotice({
      tone: result.alreadyRegistered ? 'info' : result.emailSent === false ? 'info' : 'success',
      text: result.alreadyRegistered
        ? `If ${cleanEmail} already has a pending registration, enter its verification token below or resend the token. If it is already verified, sign in instead.`
        : result.emailSent === false
          ? `Account created for ${cleanEmail}. The verification email could not be sent right now, so ask the school administrator for a token or use "Resend email token" below in a little while.`
          : `Account created. Check ${cleanEmail} for your verification link or token, or enter the token below to activate your teacher account. If you clicked the email link, you can sign in directly.`,
    });
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setVerifying(true);
    const result = await verifyTeacherToken(verifyEmail, token);
    setVerifying(false);
    if (!result.success) {
      setNotice({ tone: 'error', text: result.error ?? 'Could not verify your account.' });
      return;
    }
    navigate('/portal/login?verified=1', { replace: true });
  };

  const handleResend = async () => {
    setNotice(null);
    const cleanEmail = verifyEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setNotice({ tone: 'error', text: 'Enter the email address you registered with first.' });
      return;
    }
    setResending(true);
    const result = await resendTeacherVerification(cleanEmail);
    setResending(false);
    if (!result.success) {
      setNotice({ tone: 'error', text: result.error ?? 'Could not resend the verification email.' });
      return;
    }
    setNotice({
      tone: 'info',
      text: `If ${cleanEmail} has a pending teacher registration, a new verification token is on its way. Ask the school administrator for a token if the email does not arrive.`,
    });
  };

  if (isAuthenticated && user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-ink px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white p-8 text-center shadow-2xl">
          <Logo showText />
          <h1 className="mt-6 font-display text-2xl font-bold text-brand-ink">You are already signed in</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Teacher registration is for new teachers who are not signed in. You are signed in as{' '}
            <span className="font-semibold text-brand-ink">{user.name}</span>.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link to="/portal" className="btn-primary w-full justify-center">
              Go to the portal <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                setNotice(null);
              }}
              className="btn-outline w-full justify-center"
            >
              <LogOut className="h-4 w-4" /> Sign out and continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen overflow-x-hidden bg-white lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-brand-ink p-10 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 crest-grid opacity-50" />
        <div className="absolute -right-24 top-1/4 h-72 w-72 rounded-full bg-brand-red/25 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-brand-gold/20 blur-3xl" />

        <div className="relative">
          <Logo showText inverse />
        </div>

        <div className="relative my-auto max-w-md py-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-gold/40 bg-brand-gold/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-gold">
            Teacher registration
          </span>
          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.1] text-white">
            Create your Treasure-Gold teacher account.
          </h1>
          <p className="mt-5 text-sm leading-7 text-white/65">
            Register with your own email address. We&apos;ll send a verification link or token to your inbox to
            confirm your account before you can sign in to the portal.
          </p>

          <ul className="mt-8 space-y-4">
            {[
              { title: 'Register in a minute', body: 'Enter your name, contact details and division.' },
              { title: 'Verify your email', body: 'Click the link in your inbox, or enter the token sent there.' },
              { title: 'No email or token?', body: 'The school administrator can generate a token for you.' },
            ].map((item) => (
              <li key={item.title} className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">{item.title}</p>
                  <p className="text-xs leading-5 text-white/50">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[11px] text-white/35">
          Treasure-Gold Nursery &amp; Primary School · Treasure-Gold Secondary School
        </p>
      </div>

      <div className="flex min-w-0 flex-col bg-white">
        <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-5">
          <div className="min-w-0 lg:hidden">
            <Logo showText />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link
              to="/portal/login"
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-slate-500 hover:text-brand-red"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to sign in</span>
            </Link>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-6 sm:px-8 sm:py-8">
          <div className="w-full min-w-0 max-w-lg">
            <div className="inline-flex rounded-full border border-black/10 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-colors ${
                  mode === 'register' ? 'bg-brand-red text-white' : 'text-slate-500 hover:text-brand-ink'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" /> Create account
              </button>
              <button
                type="button"
                onClick={() => switchMode('verify')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-colors ${
                  mode === 'verify' ? 'bg-brand-red text-white' : 'text-slate-500 hover:text-brand-ink'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" /> Verify token
              </button>
            </div>

            {mode === 'register' ? (
              <>
                <h2 className="mt-5 font-display text-2xl font-bold text-brand-ink sm:text-3xl">Register as a teacher</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Use a valid email address you can access. A verification link or token will be sent there.
                </p>

                <form onSubmit={handleRegister} className="mt-6 space-y-4" noValidate>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Full name" required>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Mrs. Funmi Adeyemi"
                        autoComplete="name"
                        className={fieldClass}
                        required
                      />
                    </Field>
                    <Field label="Phone number" required>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 0803 000 0000"
                        autoComplete="tel"
                        className={fieldClass}
                        required
                      />
                    </Field>
                  </div>

                  <Field label="Email address" required>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className={fieldClass}
                      required
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="School division" required>
                      <select
                        value={division}
                        onChange={(e) => setDivision(e.target.value as TeacherDivision | '')}
                        className={fieldClass}
                        required
                      >
                        <option value="">Choose division</option>
                        {DIVISIONS.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Position / role" hint="Optional, e.g. Class Teacher, Mathematics Teacher">
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Class Teacher"
                        className={fieldClass}
                      />
                    </Field>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Password" hint="At least 8 characters." required>
                      <span className="relative block">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          autoComplete="new-password"
                          className={`${fieldClass} pr-11`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </span>
                    </Field>
                    <Field label="Confirm password" required>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        className={fieldClass}
                        required
                      />
                    </Field>
                  </div>

                  {notice && <NoticeBox notice={notice} />}

                  <button type="submit" disabled={registering} className="btn-primary w-full disabled:opacity-60">
                    {registering ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                    {registering ? 'Creating account...' : 'Create teacher account'}
                    {!registering && <ArrowRight className="h-4 w-4" />}
                  </button>
                </form>
              </>
            ) : (
              <>
                <h2 className="mt-5 font-display text-2xl font-bold text-brand-ink sm:text-3xl">Verify your teacher account</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Enter the verification token sent to your email, or the token supplied by the school administrator.
                  If your email contains a verification link, clicking it also confirms your account so you can sign in.
                </p>

                <form onSubmit={handleVerify} className="mt-6 space-y-4" noValidate>
                  <Field label="Email address" required>
                    <input
                      type="email"
                      value={verifyEmail}
                      onChange={(e) => setVerifyEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className={fieldClass}
                      required
                    />
                  </Field>

                  <Field label="Verification token" hint="The numeric token from your email or supplied by the school office." required>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={token}
                      onChange={(e) => setToken(e.target.value.replace(/[^\d\s]/g, ''))}
                      placeholder="e.g. 12345678"
                      autoComplete="one-time-code"
                      className={`${fieldClass} font-mono text-lg tracking-[0.25em]`}
                      maxLength={16}
                      required
                    />
                  </Field>

                  {notice && <NoticeBox notice={notice} />}

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      type="submit"
                      disabled={verifying}
                      className="btn-primary flex-1 justify-center disabled:opacity-60"
                    >
                      {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                      {verifying ? 'Verifying...' : 'Verify & activate account'}
                    </button>
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={resending}
                      className="btn-outline justify-center disabled:opacity-60"
                    >
                      {resending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}
                      {resending ? 'Sending...' : 'Resend email token'}
                    </button>
                  </div>
                </form>

                <p className="mt-4 rounded-xl border border-black/5 bg-slate-50 px-3.5 py-2.5 text-[11px] leading-5 text-slate-500">
                  No email or token? Ask the school administrator to generate one for{' '}
                  <span className="font-semibold text-brand-ink">your registered email</span> from the People Management
                  page.
                </p>
              </>
            )}

            <p className="mt-6 text-center text-[11px] leading-5 text-slate-400">
              Already registered?{' '}
              <Link to="/portal/login" className="font-semibold text-brand-red hover:underline">
                Sign in to the portal
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
