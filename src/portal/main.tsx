import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from '@/portal/App';
import '@/portal/index.css';
import { bootstrapAuthSession, useAuthStore } from '@/portal/store/useAuthStore';
import { bootstrapData, setSyncMode, startSyncWatcher } from '@/portal/lib/dataSync';
import { loadSiteContent } from '@/portal/lib/siteContentSync';
import { initTheme } from '@/portal/store/useThemeStore';

let booted = false;

export function bootPortal() {
  if (booted) return;
  booted = true;

  initTheme();

  if (useAuthStore.getState().isAuthenticated) {
    setSyncMode('auth');
  } else {
    setSyncMode('anon');
  }
  startSyncWatcher();

  const initialUser = useAuthStore.getState().user;
  if (initialUser?.id) void bootstrapData(initialUser.id);
  void bootstrapAuthSession();
  void loadSiteContent();

  if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/portal-sw.js').catch(() => {
        /* offline support is progressive; the portal works without it */
      });
    });
  }
}

export function mountPortal(el: HTMLElement) {
  bootPortal();
  createRoot(el).render(
    <StrictMode>
      <BrowserRouter basename="/">
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
}