import type { Metadata } from "next";
import { Manrope, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";
import { SiteNav } from "@/components/layout/site-nav";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope"
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk"
});

export const metadata: Metadata = {
  title: "AçıkHak",
  description: "Resmi kaynaklarla çalışan kamu hizmeti bilgi asistanı"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className={`${manrope.variable} ${spaceGrotesk.variable} font-sans`}>
        <AppProviders>
          <SiteNav />
          <main className="container-shell py-6">{children}</main>
        </AppProviders>
      </body>
    </html>
  );
}

