"use client";

import { useState } from "react";
import { Mail, Phone, MapPin, MessageSquare } from "lucide-react";
import PageBanner from "@/components/layout/PageBanner";

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: fd.get("subject"),
          message: `From: ${fd.get("name")} <${fd.get("email")}>\nPhone: ${fd.get("phone") || "—"}\n\n${fd.get("message")}`,
        }),
      });
      if (res.status === 401) {
        setSent(true);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not send");
      setSent(true);
      (e.target as HTMLFormElement).reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send. Email support@hamalogistics.ng");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageBanner
        title="Contact us"
        subtitle="Hama Logistics · Hama Enterprise Ng (RC 8827959)"
        crumbs={[{ label: "Contact" }]}
        tone="slate"
      />
      <div className="container-app py-12">
        <div className="grid gap-8 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-2">
            <div className="card flex gap-3 p-5">
              <Mail className="h-5 w-5 shrink-0 text-brand-600" aria-hidden />
              <div>
                <p className="text-xs font-medium uppercase text-slate-500">Email</p>
                <a href="mailto:support@hamalogistics.ng" className="font-medium text-brand-800 hover:underline">support@hamalogistics.ng</a>
              </div>
            </div>
            <div className="card flex gap-3 p-5">
              <Phone className="h-5 w-5 shrink-0 text-brand-600" aria-hidden />
              <div>
                <p className="text-xs font-medium uppercase text-slate-500">Phone / WhatsApp</p>
                <p className="font-medium text-brand-800">+234 800 000 0000</p>
              </div>
            </div>
            <div className="card flex gap-3 p-5">
              <MapPin className="h-5 w-5 shrink-0 text-brand-600" aria-hidden />
              <div>
                <p className="text-xs font-medium uppercase text-slate-500">Operations</p>
                <p className="text-sm text-slate-600">Nigeria nationwide · Currency ₦ · Africa/Lagos</p>
              </div>
            </div>
            <div className="card flex gap-3 p-5">
              <MessageSquare className="h-5 w-5 shrink-0 text-brand-600" aria-hidden />
              <div>
                <p className="text-xs font-medium uppercase text-slate-500">Signed-in users</p>
                <p className="text-sm text-slate-600">Prefer a tracked ticket? Open one from Dashboard → Support after you log in.</p>
              </div>
            </div>
          </div>

          <div className="card p-6 lg:col-span-3">
            <h2 className="text-lg font-semibold text-brand-900">Send a message</h2>
            <p className="mt-1 text-sm text-slate-500">We respond during business hours.</p>
            {sent && (
              <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                Thanks — your message was received. We will get back to you shortly.
              </p>
            )}
            {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
            <form onSubmit={onSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="name">Full name</label>
                <input id="name" name="name" className="input" required />
              </div>
              <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" name="email" type="email" className="input" required />
              </div>
              <div>
                <label className="label" htmlFor="phone">Phone</label>
                <input id="phone" name="phone" className="input" />
              </div>
              <div>
                <label className="label" htmlFor="subject">Subject</label>
                <input id="subject" name="subject" className="input" required minLength={3} />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="message">Message</label>
                <textarea id="message" name="message" className="input min-h-[140px]" required minLength={10} />
              </div>
              <div className="sm:col-span-2">
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Sending..." : "Send message"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
