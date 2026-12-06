"use client";
import Link from "next/link";
export default function DashboardOrdersPage() {
  return (
    <div className="container-app py-10">
      <h1 className="section-title">Orders</h1>
      <p className="mt-2 text-sm text-slate-500">See shipments, purchases, rentals, flights and tickets from the sidebar.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/dashboard/shipments" className="btn-outline btn-sm">Shipments</Link>
        <Link href="/dashboard/purchases" className="btn-outline btn-sm">Purchases</Link>
        <Link href="/dashboard/rentals" className="btn-outline btn-sm">Rentals</Link>
        <Link href="/dashboard/flights" className="btn-outline btn-sm">Flights</Link>
        <Link href="/dashboard/tickets" className="btn-outline btn-sm">Tickets</Link>
      </div>
    </div>
  );
}
