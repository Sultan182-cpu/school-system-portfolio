import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { DemoBanner } from "@/components/demo-banner";
import "./globals.css";

const arabicFont = IBM_Plex_Sans_Arabic({
  variable: "--font-ibm-plex-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "نظام المتابعة المدرسية",
    template: "%s | نظام المتابعة المدرسية",
  },
  description:
    "نسخة Portfolio تجريبية لعرض نظام عربي آمن لإدارة ومتابعة المدارس.",
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
  themeColor: "#071168",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={arabicFont.variable}>
      <body>
        <DemoBanner />
        {children}
      </body>
    </html>
  );
}
