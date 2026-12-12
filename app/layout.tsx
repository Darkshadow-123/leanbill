import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Leanbill: find out how much cheaper your LLM bill could be", template: "%s | Leanbill" },
  description:
    "Describe your LLM workload and see what you could save by switching models, caching, batching and routing. Free, no login.",
  openGraph: { type: "website", siteName: "Leanbill" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#050505", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Same font pairing as Movie Insights; display=swap keeps text visible while loading. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- App Router root layout: applies to every page */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=DM+Sans:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="site-header">
          <Link className="brand" href="/">Leanbill</Link>
          <a className="header-link" href="https://github.com/Darkshadow-123/leanbill" rel="noopener noreferrer" target="_blank">Open source</a>
        </header>
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
