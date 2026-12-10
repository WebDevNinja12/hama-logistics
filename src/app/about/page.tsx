import Link from "next/link";
import { Shield, MapPin, Building2, Cpu } from "lucide-react";
import PageBanner from "@/components/layout/PageBanner";

export const metadata = { title: "About" };

const pillars = [
  {
    icon: Shield,
    title: "Secure payments",
    text: "Bank-transfer checkout with unique references, proof upload and admin verification before fulfilment.",
  },
  {
    icon: MapPin,
    title: "Nationwide mobility",
    text: "Vehicles, rentals, flights, intercity tickets, e-bikes and cargo — one Nigerian Naira account.",
  },
  {
    icon: Building2,
    title: "Registered company",
    text: "Division of Hama Enterprise Ng (CAC RC 8827959). Professional operations and clear receipts.",
  },
  {
    icon: Cpu,
    title: "Powered by Hama Info Tech",
    text: "Built for mobile-first customers with role-based admin tools for staff and partners.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageBanner
        title="About Hama Logistics"
        subtitle="Mobility and logistics for Nigeria — clear prices in ₦, Africa/Lagos time"
        crumbs={[{ label: "About" }]}
      />
      <div className="container-app py-12">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-start">
          <div>
            <h2 className="text-xl font-bold text-brand-900">Who we are</h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Hama Logistics is the mobility and shipping division of{" "}
              <strong className="text-brand-800">Hama Enterprise Ng</strong> (CAC RC 8827959).
              We help individuals and businesses buy or rent vehicles, book flights and intercity
              seats, unlock e-bikes, and move goods — with every order tracked from request to delivery.
            </p>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Customers pay by bank transfer, upload proof, and receive confirmation once staff approve
              the payment. Wallet balances power quick e-bike rides. The platform is powered by{" "}
              <strong className="text-brand-800">Hama Info Tech</strong>.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/services" className="btn-primary">Explore services</Link>
              <Link href="/contact" className="btn-outline">Contact us</Link>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {pillars.map((p) => (
              <div key={p.title} className="card p-5">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <p.icon className="h-5 w-5" aria-hidden />
                </div>
                <h3 className="font-semibold text-brand-900">{p.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
