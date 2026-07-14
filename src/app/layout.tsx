import type { Metadata } from "next";
import { Manrope, JetBrains_Mono } from "next/font/google";
import { I18nProvider } from "@/lib/i18n/context";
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
  title: "HospitalLine — Электрондық кезек",
  description: "Электрондық кезек жүйесі: киоск, қызметкер панелі, шақыру экраны",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="kk" className={`${manrope.variable} ${jetbrains.variable} h-full`}>
      <body className="min-h-full font-sans antialiased">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
