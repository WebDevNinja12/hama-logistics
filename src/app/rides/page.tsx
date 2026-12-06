import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function PublicRidesPage() {
  const session = await getSession();
  if (session) redirect("/dashboard/rides");
  return (
    <div className="container-app py-16 text-center">
      <h1 className="section-title">E-bike rides</h1>
      <p className="mx-auto mt-3 max-w-md text-slate-600">
        Sign in to unlock bikes and manage your e-bike rides.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/login?next=/dashboard/rides" className="btn-primary">Log in</Link>
        <Link href="/register?next=/dashboard/rides" className="btn-outline">Register</Link>
      </div>
    </div>
  );
}
