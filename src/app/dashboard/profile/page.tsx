"use client";
import Link from "next/link";
export default function DashboardProfilePage() {
  return (
    <div className="container-app py-10">
      <h1 className="section-title">Profile</h1>
      <p className="mt-2 text-sm text-slate-500">Account settings. Use the menu for shipments, payments, wallet, flights, tickets and rides.</p>
      <Link href="/dashboard" className="btn-outline btn-sm mt-4 inline-flex">Back to overview</Link>
    </div>
  );
}
