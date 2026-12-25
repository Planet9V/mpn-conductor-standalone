import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  IBM_Plex_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { AppProviders } from "@/context/AppProviders";
import { HelpTipProvider } from "@/context/HelpTipProvider";
import { NavigationHeader } from "@/components/NavigationHeader";
import { ArchitecturalMotionShell } from "@/components/ArchitecturalMotionShell";
import { MainShell } from "@/components/MainShell";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { SiteVisitTracker } from "@/components/SiteVisitTracker";
import { ConservatoryAssistantLoader } from "@/components/ConservatoryAssistantLoader";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0B0C0E" },
    { media: "(prefers-color-scheme: light)", color: "#EFEFF2" },
  ],
};

export const metadata: Metadata = {
  title:
    "MPN Conservatory — The McKenney–Lacan Engine | Powered by Eigenia",
  description:
    "Musical Psychometric Notation, Thom Fold Dynamics, Lacanian Discourse Calculus, Multi-Voice Orchestral Synthesis, and Diagnostic Performance Synthesis — Powered by Eigenia.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "MPN · Eigenia",
  },
  icons: {
    icon: [
      { url: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/pwa-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    siteName: "MPN Conservatory · Powered by Eigenia",
    title:
      "MPN Conservatory — The McKenney–Lacan Engine | Powered by Eigenia",
    description:
      "Musical Psychometric Notation, Thom Fold Dynamics, Lacanian Discourse Calculus, Multi-Voice Orchestral Synthesis, and Diagnostic Performance Synthesis — Powered by Eigenia.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-ui-theme="cupertino"
      suppressHydrationWarning
      className={`${cormorant.variable} ${plusJakarta.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-[100dvh] bg-[var(--ui-bg)] text-[var(--ui-ink)] antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("mpn_ui_theme_v1");if(t==="cupertino"||t==="obsidian"||t==="monolith"){document.documentElement.dataset.uiTheme=t;if(t==="obsidian"){document.documentElement.classList.add("dark");}else{document.documentElement.classList.remove("dark");}}}catch(e){}})();`,
          }}
        />
        <AppProviders>
          <HelpTipProvider>
            <ArchitecturalMotionShell />
            <ServiceWorkerRegistrar />
            <SiteVisitTracker />
            <OfflineIndicator />
            <NavigationHeader />
            <MainShell>{children}</MainShell>
            <MobileBottomNav />
            <ConservatoryAssistantLoader />
          </HelpTipProvider>
        </AppProviders>
      </body>
    </html>
  );
}
