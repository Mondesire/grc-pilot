import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "GRC Pilot — Risques & Conformité",
  description:
    "Application de gestion des risques, de la conformité et des plans d'action correctifs.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-slate-50 text-slate-800 antialiased">{children}</body>
    </html>
  );
}
