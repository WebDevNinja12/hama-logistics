import Link from "next/link";
import PageBanner from "@/components/layout/PageBanner";

export const metadata = { title: "FAQ" };

const faqs = [
  {
    q: "Do I need an account to book?",
    a: "You can browse vehicles, routes and stations without an account. To book, pay, unlock a bike or place a shipment you must sign in. Unverified emails can log in but cannot complete orders until verified.",
  },
  {
    q: "How do payments work?",
    a: "Hama Logistics currently accepts bank transfer only. You receive company account details and a unique payment reference, upload proof of payment, and an admin confirms before your booking is approved. Wallet top-ups use the same flow.",
  },
  {
    q: "How long does payment confirmation take?",
    a: "Admins review the pending payments queue during business hours. Unpaid orders expire after 24 hours (configurable). You will see status updates under Payments and get an in-app notification.",
  },
  {
    q: "Can I track my shipment without logging in?",
    a: "Yes. Use Track shipment with your tracking number. Full order history and support tickets require a signed-in account.",
  },
  {
    q: "How do e-bike rides work?",
    a: "Find a station, unlock with bike code or Start on an available bike, ride, then End ride in My rides. The fare (unlock fee + per-minute) is deducted from your wallet balance.",
  },
  {
    q: "What is the difference between Buy and Request quote on vehicles?",
    a: "Standard cars and bikes can use Buy now with deposit or installments. High-value assets such as jets use Request quote / inspection only — sales staff follow up before any payment.",
  },
  {
    q: "Which currency and timezone do you use?",
    a: "All prices are in Nigerian Naira (₦). Dates and schedules use Africa/Lagos time.",
  },
  {
    q: "How do I contact support?",
    a: "Use the Contact page, open a ticket under Dashboard → Support, or message us on WhatsApp via the floating button on the public site.",
  },
];

export default function FaqPage() {
  return (
    <>
      <PageBanner
        title="Frequently asked questions"
        subtitle="Payments, bookings, tracking and accounts"
        crumbs={[{ label: "FAQ" }]}
        tone="slate"
      />
      <div className="container-app py-12">
        <div className="mx-auto max-w-3xl space-y-3">
          {faqs.map((item) => (
            <details key={item.q} className="card group p-0 open:shadow-soft">
              <summary className="cursor-pointer list-none px-5 py-4 font-semibold text-brand-900 marker:content-none">
                <span className="flex items-center justify-between gap-3">
                  {item.q}
                  <span className="text-slate-400 transition group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                {item.a}
              </p>
            </details>
          ))}
        </div>
        <p className="mt-10 text-center text-sm text-slate-500">
          Still need help?{" "}
          <Link href="/contact" className="font-medium text-brand-600 hover:underline">
            Contact us
          </Link>
        </p>
      </div>
    </>
  );
}
