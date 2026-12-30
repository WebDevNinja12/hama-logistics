"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CreditCard,
  Package,
  Users,
  Car,
  ShoppingBag,
  Plane,
  Ticket,
  Bike,
  Settings,
  ClipboardList,
  LifeBuoy,
  Wallet,
  Palette,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/payments", label: "Pending payments", icon: CreditCard },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/shipments", label: "Shipments", icon: Package },
  { href: "/admin/vehicles", label: "Vehicles", icon: ShoppingBag },
  { href: "/admin/rentals", label: "Rental fleet", icon: Car },
  { href: "/admin/flights", label: "Flights", icon: Plane },
  { href: "/admin/tickets", label: "Tickets & routes", icon: Ticket },
  { href: "/admin/rides", label: "E-bikes", icon: Bike },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/wallets", label: "Wallets", icon: Wallet },
  { href: "/admin/support", label: "Support", icon: LifeBuoy },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/design-system", label: "Design system", icon: Palette },
];

export default function AdminShell({
  children,
  role,
}: {
  children: React.ReactNode;
  role?: string;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-surface-muted">
      <header className="sticky top-0 z-30 border-b border-primary-800 bg-primary text-white">
        <div className="container-app flex h-14 items-center justify-between">
          <div>
            <p className="text-sm font-semibold tracking-tight">Hama Logistics Admin</p>
            <p className="text-[11px] text-white/60">Staff console · portal-aligned</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-white/70 sm:inline">{role || "Staff"}</span>
            <button
              type="button"
              className="rounded-control bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                window.location.href = "/admin/login";
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <div className="container-app flex flex-col gap-6 py-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-56">
          <nav className="card space-y-0.5 p-2" aria-label="Admin navigation">
            {nav.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex min-h-touch items-center gap-2.5 rounded-control px-3 py-2 text-sm font-medium transition",
                    active
                      ? "bg-secondary/10 text-secondary"
                      : "text-slate-700 hover:bg-surface-muted"
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
