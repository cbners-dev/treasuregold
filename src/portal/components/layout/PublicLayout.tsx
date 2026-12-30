import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { BackToTop } from '@/portal/components/ui/BackToTop';
import { RouteFallback } from '@/portal/components/ui/RouteFallback';

const titles: Record<string, string> = {
  '/': 'Treasure-Gold Academy | Tresure-Gold Kiddies Academy · Tresure-Gold Academy',
  '/about': 'About Us | Treasure-Gold Academy',
  '/nursery-primary': 'Tresure-Gold Kiddies Academy | Treasure-Gold Academy',
  '/high-school': 'Tresure-Gold Academy | Treasure-Gold Academy',
  '/admissions': 'Admissions | Treasure-Gold Academy',
  '/gallery': 'School Life & Gallery | Treasure-Gold Academy',
  '/news': 'News & Events | Treasure-Gold Academy',
  '/events': 'School Calendar | Treasure-Gold Academy',
  '/facilities': 'Campus & Facilities | Treasure-Gold Academy',
  '/policies': 'School Policies | Treasure-Gold Academy',
  '/contact': 'Contact Us | Treasure-Gold Academy',
  '/alumni': 'Alumni | Treasure-Gold Academy',
};

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    document.title = titles[pathname] ?? 'Treasure-Gold Academy';
  }, [pathname]);
  return null;
}

export function PublicLayout() {
  return (
    <div id="top" className="flex min-h-screen flex-col bg-white">
      <ScrollToTop />
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
      <BackToTop />
    </div>
  );
}
