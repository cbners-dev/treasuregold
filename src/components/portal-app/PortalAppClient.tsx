'use client';

import { useEffect, useRef } from 'react';

export function PortalAppClient() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mod = await import('@/portal/main');
      if (!cancelled && ref.current) mod.mountPortal(ref.current);
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return <div ref={ref} className="portal-root min-h-screen" />;
}
