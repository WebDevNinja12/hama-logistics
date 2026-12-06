"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  role: string;
  emailVerified: boolean;
};

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setUser(d.user);
      })
      .catch(() => setError("Could not load profile"));
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">Profile</h1>
        <Link href="/dashboard" className="btn-ghost btn-sm">Dashboard</Link>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {user && (
        <div className="card max-w-lg space-y-3 p-6">
          <p className="text-lg font-semibold text-brand-900">{user.firstName} {user.lastName}</p>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Email</dt><dd>{user.email || "—"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Phone</dt><dd>{user.phone || "—"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Role</dt><dd>{user.role}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-500">Email verified</dt><dd>{user.emailVerified ? "Yes" : "No"}</dd></div>
          </dl>
          <button type="button" className="btn-outline mt-4" onClick={logout}>Log out</button>
        </div>
      )}
    </div>
  );
}
