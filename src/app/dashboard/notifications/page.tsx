"use client";
import Link from "next/link";
export default function DashboardNotificationsPage() {
  return (
    <div className="container-app py-10">
      <h1 className="section-title">Notifications</h1>
      <p className="mt-2 text-sm text-slate-500">In-app alerts for payments, bookings and deliveries appear here.</p>
      <Link href="/dashboard" className="btn-outline btn-sm mt-4 inline-flex">Back to overview</Link>
    </div>
  );
}
