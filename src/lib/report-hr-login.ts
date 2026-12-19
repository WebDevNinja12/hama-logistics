/**
 * After successful staff/admin login, notify HR.
 * Env: HR_API_URL, ADMIN_SERVICE_KEY
 */
export async function reportLoginToHr(opts: {
  email?: string;
  userLabel?: string;
  role?: string;
  event?: "LOGIN" | "LOGOUT";
  ipAddress?: string;
  userAgent?: string;
}) {
  const base = (process.env.HR_API_URL || process.env.HAMA_HR_URL || "").replace(/\/$/, "");
  const key = process.env.ADMIN_SERVICE_KEY || "";
  if (!base || !key) {
    console.warn("[hr-login] HR_API_URL or ADMIN_SERVICE_KEY missing");
    return;
  }
  try {
    await fetch(`${base}/api/sectors/login-events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-service-key": key,
      },
      body: JSON.stringify({
        sector: "LOGISTICS",
        email: opts.email,
        userLabel: opts.userLabel,
        role: opts.role,
        event: opts.event || "LOGIN",
        ipAddress: opts.ipAddress,
        userAgent: opts.userAgent,
      }),
    });
  } catch (e) {
    console.warn("[hr-login]", e);
  }
}
