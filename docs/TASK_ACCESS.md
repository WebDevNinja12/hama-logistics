# Logistics Task Access

Delegated admin tasks without full ADMIN / SUPER_ADMIN.

## Storage
Grants live in `Setting` rows: key `task_access:{userId}`, JSON value per module.

## Modules
SHIPMENTS, VEHICLES, RENTALS, FLIGHTS, RIDES, PAYMENTS, CUSTOMERS, SUPPORT, SETTINGS

## Usage in routes
```ts
const access = await getLogisticsAccess(user.id, user.role);
if (!canLogistics(access, "SHIPMENTS", "MANAGE")) {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}
```

## Grant / revoke
Use `setLogisticsGrant` / `revokeLogisticsGrant` from Super Admin tools (wire UI next).

## Customers
Customer role is unchanged — Task Access is for staff/admin only.
