import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** Logistics admin task modules (delegated, not full SUPER_ADMIN) */
export type LogisticsModule =
  | "SHIPMENTS"
  | "VEHICLES"
  | "RENTALS"
  | "FLIGHTS"
  | "RIDES"
  | "PAYMENTS"
  | "CUSTOMERS"
  | "SUPPORT"
  | "SETTINGS";

export type AccessLevel = "VIEW" | "MANAGE";

const RANK = { VIEW: 1, MANAGE: 2 } as const;

export const ALL_LOGISTICS_MODULES: LogisticsModule[] = [
  "SHIPMENTS",
  "VEHICLES",
  "RENTALS",
  "FLIGHTS",
  "RIDES",
  "PAYMENTS",
  "CUSTOMERS",
  "SUPPORT",
  "SETTINGS",
];

/**
 * Stores grants in Setting key task_access:{userId} as JSON
 * until a dedicated TaskAccess table is migrated.
 */
export async function getLogisticsAccess(userId: string, role: Role) {
  const modules: Partial<Record<LogisticsModule, AccessLevel>> = {};
  const isFullAdmin = role === Role.SUPER_ADMIN || role === Role.ADMIN;

  if (isFullAdmin) {
    for (const m of ALL_LOGISTICS_MODULES) modules[m] = "MANAGE";
  }

  try {
    const row = await prisma.setting.findUnique({ where: { key: `task_access:${userId}` } });
    const data = (row?.value || {}) as Record<string, { level?: AccessLevel; expiresAt?: string; revoked?: boolean }>;
    for (const [mod, g] of Object.entries(data)) {
      if (!g || g.revoked) continue;
      if (g.expiresAt && new Date(g.expiresAt) < new Date()) continue;
      const m = mod as LogisticsModule;
      if (!ALL_LOGISTICS_MODULES.includes(m)) continue;
      const level = g.level === "MANAGE" ? "MANAGE" : "VIEW";
      if (!modules[m] || RANK[level] > RANK[modules[m]!]) modules[m] = level;
    }
  } catch {
    /* ignore */
  }

  return { isFullAdmin, modules };
}

export function canLogistics(
  access: Awaited<ReturnType<typeof getLogisticsAccess>>,
  module: LogisticsModule,
  level: AccessLevel = "VIEW"
) {
  if (access.isFullAdmin) return true;
  const g = access.modules[module];
  if (!g) return false;
  return RANK[g] >= RANK[level];
}

export async function setLogisticsGrant(
  userId: string,
  module: LogisticsModule,
  level: AccessLevel,
  expiresAt?: string | null
) {
  const key = `task_access:${userId}`;
  const existing = await prisma.setting.findUnique({ where: { key } });
  const value = { ...((existing?.value as object) || {}) } as Record<string, unknown>;
  value[module] = { level, expiresAt: expiresAt || null, revoked: false };
  await prisma.setting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

export async function revokeLogisticsGrant(userId: string, module: LogisticsModule) {
  const key = `task_access:${userId}`;
  const existing = await prisma.setting.findUnique({ where: { key } });
  if (!existing) return;
  const value = { ...((existing.value as object) || {}) } as Record<string, { revoked?: boolean }>;
  if (value[module]) value[module] = { ...value[module], revoked: true };
  await prisma.setting.update({ where: { key }, data: { value } });
}
