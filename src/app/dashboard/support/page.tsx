"use client";
import Link from "next/link";
export default function DashboardSupportPage() {
  return (
    <div className="container-app py-10">
      <h1 className="section-title">Support</h1>
      <p className="mt-2 text-sm text-slate-500">Email support@hamalogistics.ng or use the WhatsApp button for help.</p>
      <Link href="/contact" className="btn-primary btn-sm mt-4 inline-flex">Contact page</Link>
    </div>
  );
}
