import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-800 bg-brand-950 text-slate-300">
      <div className="container-app grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-semibold text-white">Hama Logistics</p>
          <p className="mt-2 text-sm text-slate-400">
            Mobility and shipping across Nigeria. Division of Hama Enterprise Ng (RC 8827959).
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold text-white">Services</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/vehicles" className="hover:text-brand-300">Vehicle sales</Link></li>
            <li><Link href="/rentals" className="hover:text-brand-300">Car rental</Link></li>
            <li><Link href="/flights" className="hover:text-brand-300">Flights</Link></li>
            <li><Link href="/tickets" className="hover:text-brand-300">Train, bus & car tickets</Link></li>
            <li><Link href="/rides" className="hover:text-brand-300">E-bike rides</Link></li>
            <li><Link href="/track" className="hover:text-brand-300">Goods shipment</Link></li>
            <li><Link href="/services" className="hover:text-brand-300">All services</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold text-white">Company</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/about" className="hover:text-brand-300">About</Link></li>
            <li><Link href="/faq" className="hover:text-brand-300">FAQ</Link></li>
            <li><Link href="/contact" className="hover:text-brand-300">Contact</Link></li>
            <li><Link href="/terms" className="hover:text-brand-300">Terms</Link></li>
            <li><Link href="/privacy" className="hover:text-brand-300">Privacy</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold text-white">Contact</h4>
          <p className="text-sm">support@hamalogistics.ng</p>
          <p className="text-sm">+234 800 000 0000</p>
          <p className="mt-2 text-xs text-slate-500">Currency: ₦ NGN · Africa/Lagos</p>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Hama Logistics · Hama Enterprise Ng · Powered by Hama Info Tech
      </div>
    </footer>
  );
}
