import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  IBM_Plex_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { AppProviders } from "@/context/AppProviders";
import { NavigationHeader } from "@/components/NavigationHeader";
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

export const metadata: Metadata = {
  title:
    "MPN Conservatory: The McKenney–Lacan Engine — Catastrophe & Cadence",
  description:
    "Musical Psychometric Notation, Thom Fold Dynamics, Lacanian Discourse Calculus, Multi-Voice Orchestral Synthesis, and Diagnostic Performance Synthesis.",
  openGraph: {
    title:
      "MPN Conservatory: The McKenney–Lacan Engine — Catastrophe & Cadence",
    description:
      "Musical Psychometric Notation, Thom Fold Dynamics, Lacanian Discourse Calculus, Multi-Voice Orchestral Synthesis, and Diagnostic Performance Synthesis.",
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
      className={`${cormorant.variable} ${plusJakarta.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-screen bg-[#FBF9F5] text-[#1C1917] antialiased">
        <AppProviders>
          <NavigationHeader />
          <main className="mx-auto max-w-[1680px] px-4 py-5 sm:px-6 lg:px-8">
            {children}
          </main>
        </AppProviders>
      </body>
    </html>
  );
}
