import type { Metadata, Viewport } from "next";
import { DM_Sans, Outfit } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { siteUrl } from "@/lib/site";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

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
      <html lang="en" className={`${outfit.variable} ${dmSans.variable}`}>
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
