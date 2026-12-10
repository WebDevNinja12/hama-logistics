import Link from "next/link";
import {
  Package,
  Car,
  ShoppingBag,
  Plane,
  Ticket,
  Bike,
  CreditCard,
  Wallet,
  Bell,
  LifeBuoy,
} from "lucide-react";
import { getSession } from "@/lib/auth";

const quick = [
  { href: "/track", label: "Ship / track", icon: Package },
  { href: "/rentals", label: "Rent a car", icon: Car },
  { href: "/vehicles", label: "Buy vehicle", icon: ShoppingBag },
  { href: "/flights", label: "Book flight", icon: Plane },
  { href: "/tickets", label: "Buy ticket", icon: Ticket },
  { href: "/rides", label: "E-bike ride", icon: Bike },
  { href: "/dashboard/wallet", label: "Wallet", icon: Wallet },
  { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
];

export default async function DashboardHomePage() {
  const session = await getSession();
  const name = session?.name?.split(" ")[0] || "there";

  return (
    <div className="container-app space-y-8 py-10">
      <div>
        <h1 className="section-title">Welcome, {name}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage bookings, payments and your wallet from one place.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Quick actions
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quick.map((q) => (
            <Link
              key={q.href}
              href={q.href}
              className="card flex flex-col items-center gap-2 p-4 text-center transition hover:-translate-y-0.5 hover:shadow-soft"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <q.icon className="h-5 w-5" aria-hidden />
              </div>
              <span className="text-sm font-medium text-brand-900">{q.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="card p-5">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand-900">
            <Package className="h-4 w-4" aria-hidden /> Orders
          </div>
          <p className="text-sm text-slate-500">Shipments, purchases, rentals, flights and tickets.</p>
          <Link href="/dashboard/orders" className="mt-3 inline-block text-sm font-medium text-brand-600 hover:underline">
            View orders →
          </Link>
        </div>
        <div className="card p-5">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand-900">
            <Bell className="h-4 w-4" aria-hidden /> Notifications
          </div>
          <p className="text-sm text-slate-500">Payment approvals and booking updates.</p>
          <Link href="/dashboard/notifications" className="mt-3 inline-block text-sm font-medium text-brand-600 hover:underline">
            Open inbox →
          </Link>
        </div>
        <div className="card p-5">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand-900">
            <LifeBuoy className="h-4 w-4" aria-hidden /> Support
          </div>
          <p className="text-sm text-slate-500">Raise a ticket or check existing requests.</p>
          <Link href="/dashboard/support" className="mt-3 inline-block text-sm font-medium text-brand-600 hover:underline">
            Get help →
          </Link>
        </div>
      </section>
    </div>
  );
}
