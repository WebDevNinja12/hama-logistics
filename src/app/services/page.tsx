import Link from "next/link";
import {
  Plane,
  Car,
  Package,
  Bike,
  Ticket,
  ShoppingBag,
  ArrowRight,
} from "lucide-react";

const services = [
  {
    href: "/vehicles",
    icon: ShoppingBag,
    title: "Vehicle & aircraft sales",
    desc: "Browse cars, bikes and aircraft. Buy with deposit or full payment, or request a quote for high-value assets.",
    action: "Browse catalogue",
  },
  {
    href: "/rentals",
    icon: Car,
    title: "Car rental",
    desc: "Search available cars by dates and location. Pay by bank transfer; admin confirms after proof.",
    action: "Find a car",
  },
  {
    href: "/flights",
    icon: Plane,
    title: "Flights",
    desc: "Submit a flight request. Receive a quote, pay by transfer, then get your e-ticket when confirmed.",
    action: "Request a flight",
  },
  {
    href: "/tickets",
    icon: Ticket,
    title: "Transport tickets",
    desc: "Book seats on train, bus and intercity routes. Tickets include a QR code for validation.",
    action: "View routes",
  },
  {
    href: "/rides",
    icon: Bike,
    title: "E-bike rides",
    desc: "Locate stations, unlock a bike and pay from your wallet balance after top-up.",
    action: "See stations",
  },
  {
    href: "/track",
    icon: Package,
    title: "Goods shipment",
    desc: "Get a quote, book cargo and track delivery status with your tracking number.",
    action: "Ship or track",
  },
];

export default function ServicesPage() {
  return (
    <>
      <section className="bg-gradient-to-br from-primary via-primary-700 to-secondary text-white">
        <div className="container-app py-14 sm:py-16 lg:py-20">
          <p className="text-sm text-white/70">Home / Services</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Services</h1>
          <p className="mt-3 max-w-xl text-base text-white/80">
            Mobility and logistics under one brand. Login is required to place orders; browsing is open.
          </p>
        </div>
      </section>

      <section className="container-app py-12 sm:py-16">
        <div className="grid gap-5 lg:grid-cols-2">
          {services.map((s) => (
            <article key={s.href} className="card flex flex-col p-6 sm:flex-row sm:items-start sm:gap-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-secondary">
                <s.icon className="h-6 w-6" aria-hidden />
              </span>
              <div className="mt-4 flex-1 sm:mt-0">
                <h2 className="text-lg font-semibold text-primary">{s.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                <Link
                  href={s.href}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:underline"
                >
                  {s.action}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-12 rounded-card border border-surface-border bg-surface-muted p-6 text-center sm:p-8">
          <p className="font-semibold text-primary">Already registered?</p>
          <p className="mt-1 text-sm text-slate-600">Sign in to manage bookings, wallet and payments.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link href="/login" className="btn-primary btn-sm">
              Sign in
            </Link>
            <Link href="/register" className="btn-outline btn-sm">
              Create account
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
