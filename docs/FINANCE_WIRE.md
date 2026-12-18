# Logistics → Finance

Env:
```
HAMA_FINANCE_URL=https://hama-finance-app.vercel.app
HAMA_FINANCE_KEY_ID=...
HAMA_FINANCE_SECRET=...
```

On payment SUCCESS:
```ts
import { notifyLogisticsPayment } from "@/lib/hama-finance";
await notifyLogisticsPayment(payment.id, Number(payment.amount), `Logistics ${payment.reference}`);
```
