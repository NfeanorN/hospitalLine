import type { Metadata } from "next";
import { cookies } from "next/headers";
import { I18nProvider } from "@/lib/i18n/context";
import type { Locale } from "@/lib/i18n/types";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bridge KZ — №7 Қалалық клиникалық аурухана (ГКБ №7)",
  description:
    "Алматы қ. «№7 Қалалық клиникалық ауруханасы» электрондық кезек жүйесі (Bridge KZ): киоск, қызметкер панелі, шақыру экраны",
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
    <html lang={initialLocale} className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@500;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full font-sans antialiased">
        <I18nProvider initialLocale={initialLocale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
