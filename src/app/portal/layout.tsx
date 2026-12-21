import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Portal | Treasure-Gold Academy',
  description: 'Treasure-Gold Academy school portal.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/brand/tga-favicon.ico', sizes: 'any' },
      { url: '/brand/tga-icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/brand/tga-icon-512.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: '/brand/tga-apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: ['/brand/tga-favicon.ico'],
  },
};

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
