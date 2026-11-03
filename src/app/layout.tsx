import type { Metadata } from "next";
import { Manrope, JetBrains_Mono } from "next/font/google";
import { cookies } from "next/headers";
import { I18nProvider } from "@/lib/i18n/context";
import type { Locale } from "@/lib/i18n/types";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "700", "800"],
});

export const metadata: Metadata = {
  title: "№7 Қалалық емхана — Электрондық кезек",
  description:
    "Алматы қ. №7 қалалық емханасының электрондық кезек жүйесі: киоск, қызметкер панелі, шақыру экраны",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/clinic-logo.png",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let initialLocale: Locale = "kk";
  if (!process.env.NEXT_PUBLIC_BASE_PATH) {
    try {
      const cookieStore = await cookies();
      const rawLocale = cookieStore.get("hospitalline-locale")?.value;
      if (rawLocale === "ru") initialLocale = "ru";
    } catch {
      initialLocale = "kk";
    }
  }

  return (
    <html lang={initialLocale} className={`${manrope.variable} ${jetbrains.variable} h-full`}>
      <body className="min-h-full font-sans antialiased">
        <I18nProvider initialLocale={initialLocale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
