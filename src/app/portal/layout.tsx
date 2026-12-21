import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Portal | Treasure-Gold Academy',
  description: 'Treasure-Gold Academy school portal.',
};

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
