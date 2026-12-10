"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import PasswordInput from "@/components/ui/PasswordInput";
import { Shield } from "lucide-react";

function AdminLoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const next = search.get("next") || "/admin";
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: fd.get("identifier"),
          password: fd.get("password"),
          panel: "admin",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      const role = data.user?.role;
      if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        throw new Error("This portal is for staff only. Use the customer sign-in page.");
      }
      const dest = next.startsWith("/admin") && next !== "/admin/login" ? next : "/admin";
      router.push(dest);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-950 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center text-white">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
            <Shield className="h-6 w-6 text-accent-400" aria-hidden />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Hama Admin</h1>
          <p className="mt-1 text-sm text-brand-200">Staff portal · Hama Logistics</p>
        </div>

        <form onSubmit={onSubmit} className="rounded-2xl bg-white p-6 shadow-xl sm:p-8">
          <h2 className="text-lg font-semibold text-brand-900">Staff sign in</h2>
          <p className="mt-1 text-sm text-slate-500">Admins and super admins only</p>

          {error && (
            <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-center text-sm text-red-700">{error}</p>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="admin-identifier">Email or phone</label>
              <input
                id="admin-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                required
                className="input"
                placeholder="admin@hamalogistics.ng"
              />
            </div>
            <div>
              <label className="label" htmlFor="admin-password">Password</label>
              <PasswordInput id="admin-password" name="password" required autoComplete="current-password" />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign in to admin"}
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            Customer account?{" "}
            <Link href="/login" className="font-medium text-brand-600 hover:underline">
              Customer sign in
            </Link>
          </p>
        </form>

        <p className="mt-6 text-center text-xs text-brand-300">
          Hama Enterprise Ng · RC 8827959 · Powered by Hama Info Tech
        </p>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-brand-950 text-white">Loading...</div>}>
      <AdminLoginForm />
    </Suspense>
  );
}
