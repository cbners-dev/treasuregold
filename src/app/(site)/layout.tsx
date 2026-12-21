import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppFab } from "@/components/layout/WhatsAppFab";
import { getActiveAnnouncement, getSettings } from "@/lib/content";
import { DEFAULT_WHATSAPP_MESSAGE } from "@/lib/utils";

// Public pages read live content from the database on every request so that
// admin edits are visible immediately without a redeploy.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const customIcon = settings.faviconUrl?.trim();
  const icons: Metadata["icons"] = customIcon
    ? {
        icon: [{ url: customIcon }],
        apple: [{ url: customIcon }],
        shortcut: [customIcon],
      }
    : {
        icon: [
          { url: "/brand/tga-favicon.ico", sizes: "any" },
          { url: "/brand/tga-icon-192.png", type: "image/png", sizes: "192x192" },
          { url: "/brand/tga-icon-512.png", type: "image/png", sizes: "512x512" },
        ],
        apple: [{ url: "/brand/tga-apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
        shortcut: ["/brand/tga-favicon.ico"],
      };

  return {
    icons,
    manifest: "/manifest.webmanifest",
  };
}

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const [settings, announcement] = await Promise.all([getSettings(), getActiveAnnouncement()]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-navy focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>
      <Header
        settings={{
          schoolName: settings.schoolName,
          motto: settings.motto,
          logoUrl: settings.logoUrl,
          address: settings.address,
          phonePrimary: settings.phonePrimary,
          phoneSecondary: settings.phoneSecondary,
          whatsappNumber: settings.whatsappNumber,
        }}
        announcement={
          announcement
            ? {
                title: announcement.title,
                message: announcement.message,
                linkLabel: announcement.linkLabel,
                linkUrl: announcement.linkUrl,
              }
            : null
        }
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer settings={settings} />
      <WhatsAppFab number={settings.whatsappNumber} message={DEFAULT_WHATSAPP_MESSAGE} />
    </div>
  );
}
