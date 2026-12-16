import Link from "next/link";
import {
  Plane,
  Car,
  Package,
  Bike,
  Ticket,
  ShoppingBag,
  Shield,
  Clock,
  MapPin,
  CreditCard,
  ArrowRight,
  CheckCircle2,
  Headphones,
} from "lucide-react";

const services = [
  {
    href: "/vehicles",
    icon: ShoppingBag,
    title: "Vehicle & aircraft sales",
    desc: "Cars, bikes and aircraft. Buy, pay a deposit or request inspection.",
  },
  {
    href: "/rentals",
    icon: Car,
    title: "Car rental",
    desc: "Daily or hourly hire across major cities, with or without a driver.",
  },
  {
    href: "/flights",
    icon: Plane,
    title: "Flight booking",
    desc: "Request flights, get a quote, pay by bank transfer and receive e-tickets.",
  },
  {
    href: "/tickets",
    icon: Ticket,
    title: "Transport tickets",
    desc: "Train, bus and intercity seats with QR validation.",
  },
  {
    href: "/rides",
    icon: Bike,
    title: "E-bike rides",
    desc: "Unlock at stations, ride and pay from your Hama wallet.",
  },
  {
    href: "/track",
    icon: Package,
    title: "Goods shipment",
    desc: "Quote, book and track cargo nationwide with live status.",
  },
];

const steps = [
  { n: "1", title: "Create an account", desc: "Register with email and phone. Verify when prompted." },
  { n: "2", title: "Choose a service", desc: "Browse vehicles, rentals, flights, tickets, rides or shipping." },
  { n: "3", title: "Pay by bank transfer", desc: "Transfer to our company account and upload proof of payment." },
  { n: "4", title: "We confirm", desc: "Admin verifies payment, then your booking or order is approved." },
];

const trust = [
  { icon: Shield, title: "Secure payments", desc: "Bank transfer with proof review. No card data stored on site." },
  { icon: Clock, title: "Clear timelines", desc: "Unpaid orders expire; approved payments get a receipt reference." },
  { icon: MapPin, title: "Nigeria-first", desc: "Priced in ₦, Lagos timezone, coverage built for local routes." },
  { icon: CreditCard, title: "One wallet", desc: "Top up once and use balance for e-bikes and quick payments." },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-primary text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{
            backgroundImage:
              "url(https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1600&q=60)",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/95 to-secondary/40" />
        <div className="container-app relative py-16 sm:py-20 lg:py-28">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-white/90 backdrop-blur">
            Hama Enterprise Ng · CAC RC 8827959
          </p>
          <h1 className="max-w-3xl text-3xl font-extrabold leading-[1.15] tracking-tight sm:text-4xl lg:text-5xl">
            Logistics & mobility for Nigeria —{" "}
            <span className="text-accent">people and cargo</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
            Flights, car hire, tickets, e-bikes, vehicle sales and nationwide shipping. One account,
            bank-transfer payments in Naira, admin-confirmed bookings.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/services" className="btn-accent btn-lg">
              Explore services
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/track"
              className="btn btn-lg border border-white/30 bg-white/10 text-white backdrop-blur hover:bg-white/20"
            >
              Track shipment
            </Link>
            <Link href="/register" className="btn-outline btn-lg border-white/40 bg-transparent text-white hover:bg-white/10">
              Create account
            </Link>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-accent" aria-hidden /> Prices in ₦
            </li>
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-accent" aria-hidden /> Bank transfer + proof
            </li>
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-accent" aria-hidden /> Separate admin console
            </li>
          </ul>
        </div>
      </section>

      {/* Services */}
      <section className="container-app py-14 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="section-title">What you can do</h2>
          <p className="mt-2 text-slate-600">
            Sign in to book or buy. Guests can browse listings in read-only mode.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="card group flex flex-col p-5 transition duration-200 hover:border-secondary/30 hover:shadow-soft"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-secondary">
                <s.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-4 text-base font-semibold text-primary group-hover:text-secondary">
                {s.title}
              </h3>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600">{s.desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-secondary">
                Open <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-surface-muted py-14 sm:py-16">
        <div className="container-app">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="section-title">How it works</h2>
            <p className="mt-2 text-slate-600">Four steps from signup to confirmed booking</p>
          </div>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <li key={step.n} className="card relative p-5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-white">
                  {step.n}
                </span>
                <h3 className="mt-3 font-semibold text-primary">{step.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Trust */}
      <section className="container-app py-14 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="section-title">Built for trust</h2>
          <p className="mt-2 text-slate-600">Professional ops for customers and staff</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {trust.map((t) => (
            <div key={t.title} className="rounded-card border border-surface-border bg-white p-5">
              <t.icon className="h-6 w-6 text-secondary" aria-hidden />
              <h3 className="mt-3 font-semibold text-primary">{t.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{t.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Support strip */}
      <section className="border-y border-surface-border bg-white">
        <div className="container-app flex flex-col items-start justify-between gap-4 py-8 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
              <Headphones className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="font-semibold text-primary">Need help with a booking?</p>
              <p className="text-sm text-slate-600">Contact us or open a support ticket from your dashboard.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/contact" className="btn-outline btn-sm">
              Contact
            </Link>
            <Link href="/faq" className="btn-ghost btn-sm">
              FAQ
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-app py-14 sm:py-16">
        <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary-700 px-6 py-10 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">Ready to move?</h2>
          <p className="mx-auto mt-2 max-w-md text-white/80">
            Create a free customer account. Staff use the separate admin sign-in.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn-accent btn-lg">
              Get started
            </Link>
            <Link href="/login" className="btn btn-lg border border-white/30 bg-white/10 text-white hover:bg-white/20">
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
