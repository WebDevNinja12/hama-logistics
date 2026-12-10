"use client";

import { usePathname } from "next/navigation";
import SiteBanner from "@/components/layout/SiteBanner";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import WhatsAppButton from "@/components/layout/WhatsAppButton";

/** Public site chrome is hidden on the separate admin panel. */
export default function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const isAdminPanel = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isAdminPanel) {
    return <div className="min-h-screen bg-slate-100">{children}</div>;
  }

  return (
    <>
      <SiteBanner />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
