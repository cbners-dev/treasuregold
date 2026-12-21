import type { Metadata, Viewport } from "next";
import { Manrope, Playfair_Display } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Treasure-Gold Academy | Igoba, Akure North, Ondo State",
    template: "%s | Treasure-Gold Academy",
  },
  description:
    "A caring learning community in Igoba, Akure North, Ondo State, committed to academic excellence, discipline, creativity, and values that prepare children for a brighter tomorrow.",
  applicationName: "Treasure-Gold Academy",
  keywords: [
    "Treasure-Gold Academy",
    "school in Akure",
    "Igoba school",
    "Akure North school",
    "nursery primary secondary Ondo State",
  ],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/brand/tga-favicon.ico", sizes: "any" },
      { url: "/brand/tga-icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/brand/tga-icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/brand/tga-apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/brand/tga-favicon.ico"],
  },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: "Treasure-Gold Academy",
    title: "Treasure-Gold Academy | Growing Bright Minds. Building Godly Character.",
    description:
      "Nursery, Primary and Junior Secondary education in Igoba, Akure North, Ondo State. God Is Our Knowledge Instructor.",
    images: [{ url: "/images/students-group.jpg", width: 457, height: 352, alt: "Treasure-Gold Academy pupils" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#071A4A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${manrope.variable} ${playfair.variable}`}>
      <body>{children}</body>
    </html>
  );
}
