# Logistics → HR login feed

Set on Vercel:
```
HR_API_URL=https://YOUR-HR.vercel.app
ADMIN_SERVICE_KEY=<same as portal/HR>
```

After successful admin/staff login:
```ts
import { reportLoginToHr } from "@/lib/report-hr-login";
await reportLoginToHr({ email: user.email, userLabel: user.name, role: user.role });
```
