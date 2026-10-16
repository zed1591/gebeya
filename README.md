# Gebeya Marketplace

React, TypeScript, Vite, and Supabase marketplace for Ethiopian products. The repository contains the web client, Supabase migrations, and Edge Functions.

## Local setup

1. Use Node.js 20 or newer and install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and provide the Supabase project URL and publishable/anon key.
3. Apply the SQL migrations in `supabase/migrations/` to the intended Supabase project.
4. Start the app with `npm run dev`; create a production bundle with `npm run build`.

Never put a Supabase service role key, payment provider key, webhook secret, or user password in a `VITE_` variable. Vite embeds `VITE_` values in browser code. Store server credentials only in the deployment provider's secret store or local ignored `.env` file.

## First administrator

Admin access comes only from `public.admin_users`. There is no default account, email-pattern shortcut, self-promotion, or first-user bootstrap. After the migrations are applied, sign up the intended administrator through Supabase Auth, then use the Supabase SQL editor as the project owner to grant the first super-admin by that user's Auth UUID:

```sql
INSERT INTO public.admin_users (user_id, role)
VALUES ('<auth-user-uuid>', 'super_admin');
```

After that, super-admins can manage administrator membership through the application. Password recovery is handled through Supabase Auth; temporary passwords must be set through a trusted server-side administrative workflow, never embedded in source or docs.

## Payment deployment

Mobile money payments stay pending until the ArifPay callback is authenticated and matches the pending order's reference and exact amount. There is no fake-success fallback and the browser cannot mark an order paid. Before enabling mobile payments, deploy `process-payment` and `payment-webhook` and configure their server-side secrets: `ARIFPAY_API_KEY`, `ARIFPAY_API_URL`, `ARIFPAY_WEBHOOK_SECRET`, `PUBLIC_APP_URL`, `ALLOWED_ORIGINS`, and Supabase's standard Edge Function secrets. `PUBLIC_APP_URL` must be the HTTPS production origin. Generate a random webhook secret and use the same value in both functions.

Card checkout is not available until a hosted payment provider integration is implemented. Do not collect raw card numbers in this application.

## Security notes

- Keep Supabase Row Level Security enabled and apply the latest migration before deployment.
- The first `admin_users` grant is a database-owner operation; authenticated users cannot bootstrap an empty admin table.
- Keep service-role and provider keys out of client bundles, logs, source control, and support messages.
- Verify production origins, callback delivery, database backups, email configuration, and provider sandbox-to-production approval before accepting real payments.

## Useful commands

```sh
npm run dev
npm run build
npm run preview
supabase db push
supabase functions deploy process-payment
supabase functions deploy payment-webhook
```
