import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import AppChrome from "@/components/layout/AppChrome";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: {
    default: "Hama Logistics | Mobility & Shipping across Nigeria",
    template: "%s | Hama Logistics",
  },
  description:
    "Book flights, rent cars, buy vehicles, and ship goods with Hama Logistics — Hama Enterprise Ng (CAC RC 8827959).",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-NG">
      <body className={`${inter.variable} flex min-h-screen flex-col font-sans antialiased`}>
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}
