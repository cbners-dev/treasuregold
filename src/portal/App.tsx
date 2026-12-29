import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '@/portal/components/layout/PublicLayout';
import { PortalLayout } from '@/portal/components/portal/PortalLayout';
import { RequireAuth, RequireFeature, RequireRole } from '@/portal/components/portal/Guards';
import { RouteFallback } from '@/portal/components/ui/RouteFallback';
import type { Feature } from '@/portal/lib/access';
import { useAuthStore } from '@/portal/store/useAuthStore';

const HomePage = lazy(() => import('@/portal/pages/Home'));
const AboutPage = lazy(() => import('@/portal/pages/About'));
const AdmissionsPage = lazy(() => import('@/portal/pages/Admissions'));
const DivisionPage = lazy(() =>
  import('@/portal/pages/DivisionPage').then((m) => ({ default: m.DivisionPage })),
);
const GalleryPage = lazy(() => import('@/portal/pages/Gallery'));
const NewsPage = lazy(() => import('@/portal/pages/News'));
const EventsPage = lazy(() => import('@/portal/pages/Events'));
const FacilitiesPage = lazy(() => import('@/portal/pages/Facilities'));
const PoliciesPage = lazy(() => import('@/portal/pages/Policies'));
const ContactPage = lazy(() => import('@/portal/pages/Contact'));
const AlumniPage = lazy(() => import('@/portal/pages/Alumni'));
const NotFound = lazy(() => import('@/portal/pages/NotFound'));

const PortalLogin = lazy(() => import('@/portal/pages/portal/Login'));
const PortalTeacherRegister = lazy(() => import('@/portal/pages/portal/TeacherRegister'));
const PortalDashboard = lazy(() => import('@/portal/pages/portal/Dashboard'));
const PortalOwner = lazy(() => import('@/portal/pages/portal/Owner'));
const PortalOwnerSchools = lazy(() =>
  import('@/portal/pages/portal/Owner').then((m) => ({ default: m.OwnerSchools })),
);
const PortalOwnerSubscriptions = lazy(() =>
  import('@/portal/pages/portal/Owner').then((m) => ({ default: m.OwnerSubscriptions })),
);
const PortalOwnerPaystack = lazy(() =>
  import('@/portal/pages/portal/Owner').then((m) => ({ default: m.OwnerPaystack })),
);
const PortalOwnerAudit = lazy(() =>
  import('@/portal/pages/portal/Owner').then((m) => ({ default: m.OwnerAudit })),
);
const PortalOwnerSettings = lazy(() =>
  import('@/portal/pages/portal/Owner').then((m) => ({ default: m.OwnerSettings })),
);
const PortalOwnerFeatures = lazy(() =>
  import('@/portal/pages/portal/Owner').then((m) => ({ default: m.OwnerFeatures })),
);
const PortalAdmissions = lazy(() => import('@/portal/pages/portal/Admissions'));
const PortalStudents = lazy(() => import('@/portal/pages/portal/Students'));
const PortalFees = lazy(() => import('@/portal/pages/portal/Fees'));
const PortalPaymentApprovals = lazy(() => import('@/portal/pages/portal/PaymentApprovals'));
const PortalIdCards = lazy(() => import('@/portal/pages/portal/IdCards'));
const PortalFeeCategories = lazy(() => import('@/portal/pages/portal/FeeCategories'));
const PortalFeeAnalytics = lazy(() => import('@/portal/pages/portal/FeeAnalytics'));
const PortalPaymentSettings = lazy(() => import('@/portal/pages/portal/PaymentSettings'));
const PortalLibrary = lazy(() => import('@/portal/pages/portal/Library'));
const PortalLms = lazy(() => import('@/portal/pages/portal/Lms'));
const PortalTimetable = lazy(() => import('@/portal/pages/portal/Timetable'));
const PortalResults = lazy(() => import('@/portal/pages/portal/Results'));
const PortalAttendance = lazy(() => import('@/portal/pages/portal/Attendance'));
const PortalAnnouncements = lazy(() => import('@/portal/pages/portal/Announcements'));
const PortalMessages = lazy(() => import('@/portal/pages/portal/Messages'));
const PortalWebsite = lazy(() => import('@/portal/pages/portal/WebsiteContent'));
const PortalTeam = lazy(() => import('@/portal/pages/portal/Team'));
const PortalProfile = lazy(() => import('@/portal/pages/portal/Profile'));
const ForcePasswordChange = lazy(() => import('@/portal/pages/portal/ForcePasswordChange'));
const PortalSubscription = lazy(() => import('@/portal/pages/portal/Subscription'));
const PortalAssignments = lazy(() => import('@/portal/pages/portal/Assignments'));
const PortalQuizzes = lazy(() => import('@/portal/pages/portal/Quizzes'));
const PortalAchievements = lazy(() => import('@/portal/pages/portal/Achievements'));
const PortalReading = lazy(() => import('@/portal/pages/portal/Reading'));
const PortalTutor = lazy(() => import('@/portal/pages/portal/Tutor'));
const PortalCompetitions = lazy(() => import('@/portal/pages/portal/Competitions'));
const PortalKingdomBuilders = lazy(() => import('@/portal/pages/portal/KingdomBuilders'));
const PortalProgress = lazy(() => import('@/portal/pages/portal/Progress'));
const PortalAcademicSettings = lazy(() =>
  import('@/portal/pages/portal/AcademicSettings'),
);

/** Every portal route is wrapped in the same role + school plan gate used by
 *  the navigation and dashboard. */
function RoleRoute({ feature, children }: { feature: Feature; children: React.ReactNode }) {
  return <RequireFeature feature={feature}>{children}</RequireFeature>;
}

/** The portal home is role-aware: software owners get the platform console,
 *  everyone else gets their school dashboard. */
function PortalHome() {
  const role = useAuthStore((s) => s.user?.role);
  return role === 'SOFTWARE_OWNER' ? <PortalOwner /> : <PortalDashboard />;
}

function OwnerOnly({ children }: { children: React.ReactNode }) {
  return <RequireRole roles={['SOFTWARE_OWNER']}>{children}</RequireRole>;
}

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<Navigate to="/portal/login" replace />} />

        {/* Portal sign-in (standalone layout) */}
        <Route path="/portal/login" element={<PortalLogin />} />

        {/* Teacher self-registration and token verification (standalone layout) */}
        <Route
          path="/portal/teacher/register"
          element={<PortalTeacherRegister initialMode="register" />}
        />
        <Route
          path="/portal/teacher/verify"
          element={<PortalTeacherRegister initialMode="verify" />}
        />

        {/* Forced/standalone password change for accounts using a temporary password */}
        <Route
          path="/portal/change-password"
          element={<RequireAuth><ForcePasswordChange /></RequireAuth>}
        />

        {/* Protected portal */}
        <Route path="/portal" element={<RequireAuth><PortalLayout /></RequireAuth>}>
          <Route index element={<PortalHome />} />
          <Route path="platform/schools" element={<OwnerOnly><PortalOwnerSchools /></OwnerOnly>} />
          <Route path="platform/features" element={<OwnerOnly><PortalOwnerFeatures /></OwnerOnly>} />
          <Route path="platform/subscriptions" element={<OwnerOnly><PortalOwnerSubscriptions /></OwnerOnly>} />
          <Route path="platform/paystack" element={<OwnerOnly><PortalOwnerPaystack /></OwnerOnly>} />
          <Route path="platform/audit" element={<OwnerOnly><PortalOwnerAudit /></OwnerOnly>} />
          <Route path="platform/settings" element={<OwnerOnly><PortalOwnerSettings /></OwnerOnly>} />
          <Route path="admissions" element={<RoleRoute feature="admissions"><PortalAdmissions /></RoleRoute>} />
          <Route path="students" element={<RoleRoute feature="students"><PortalStudents /></RoleRoute>} />
          <Route path="fees" element={<RoleRoute feature="fees"><PortalFees /></RoleRoute>} />
          <Route path="payment-approvals" element={<RoleRoute feature="fee-approvals"><PortalPaymentApprovals /></RoleRoute>} />
          <Route path="id-cards" element={<RoleRoute feature="id-cards"><PortalIdCards /></RoleRoute>} />
          <Route path="fee-categories" element={<RoleRoute feature="fee-categories"><PortalFeeCategories /></RoleRoute>} />
          <Route path="fee-analytics" element={<RoleRoute feature="fee-analytics"><PortalFeeAnalytics /></RoleRoute>} />
          <Route path="payment-settings" element={<RoleRoute feature="payment-settings"><PortalPaymentSettings /></RoleRoute>} />
          <Route path="library" element={<RoleRoute feature="library"><PortalLibrary /></RoleRoute>} />
          <Route path="lms" element={<RoleRoute feature="lms"><PortalLms /></RoleRoute>} />
          <Route path="assignments" element={<RoleRoute feature="assignments"><PortalAssignments /></RoleRoute>} />
          <Route path="quiz" element={<RoleRoute feature="quizzes"><PortalQuizzes /></RoleRoute>} />
          <Route path="cbt" element={<Navigate to="/portal/lms?type=CBT" replace />} />
          <Route path="achievements" element={<RoleRoute feature="achievements"><PortalAchievements /></RoleRoute>} />
          <Route path="reading" element={<RoleRoute feature="reading"><PortalReading /></RoleRoute>} />
          <Route path="tutor" element={<RoleRoute feature="tutor"><PortalTutor /></RoleRoute>} />
          <Route path="competitions" element={<RoleRoute feature="competitions"><PortalCompetitions /></RoleRoute>} />
          <Route path="kingdom-builders" element={<RoleRoute feature="kingdom"><PortalKingdomBuilders /></RoleRoute>} />
          <Route path="progress" element={<RoleRoute feature="progress"><PortalProgress /></RoleRoute>} />
          <Route path="academic-settings" element={<RoleRoute feature="academics"><PortalAcademicSettings /></RoleRoute>} />
          <Route path="timetable" element={<RoleRoute feature="timetable"><PortalTimetable /></RoleRoute>} />
          <Route path="results" element={<RoleRoute feature="results"><PortalResults /></RoleRoute>} />
          <Route path="attendance" element={<RoleRoute feature="attendance"><PortalAttendance /></RoleRoute>} />
          <Route path="announcements" element={<RoleRoute feature="announcements"><PortalAnnouncements /></RoleRoute>} />
          <Route path="messages" element={<RoleRoute feature="messages"><PortalMessages /></RoleRoute>} />
          <Route path="website" element={<RoleRoute feature="website"><PortalWebsite /></RoleRoute>} />
          <Route path="team" element={<RoleRoute feature="team"><PortalTeam /></RoleRoute>} />
          <Route path="profile" element={<RoleRoute feature="profile"><PortalProfile /></RoleRoute>} />
          <Route path="subscription" element={<RoleRoute feature="subscription"><PortalSubscription /></RoleRoute>} />
        </Route>
        <Route path="*" element={<div className="py-16 text-center"><p className="font-display text-5xl font-bold text-brand-gold/40">404</p><h1 className="mt-2 font-display text-2xl font-bold text-brand-ink">Portal page not found</h1><p className="mt-2 text-sm text-slate-500">The page you requested does not exist in the portal.</p><Link to="/portal" className="btn-primary mt-6">Back to dashboard</Link></div>} />
      </Routes>
    </Suspense>
  );
}