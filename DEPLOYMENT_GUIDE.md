# Deployment

## Frontend

1. Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_APP_URL` in the hosting provider. Set `VITE_APP_URL` to the canonical HTTPS origin where this build is deployed.
2. Add only public contact and social URLs that the organization has verified: `VITE_PUBLIC_CONTACT_ADDRESS`, `VITE_PUBLIC_CONTACT_PHONE`, `VITE_PUBLIC_CONTACT_EMAIL`, `VITE_LINKEDIN_LINK`, and `VITE_TELEGRAM_LINK`.
3. Build with `npm run build` and deploy `dist/`. Configure SPA fallback routing to `index.html`.
4. Serve over HTTPS and set restrictive security headers for CSP, HSTS, frame protection, MIME sniffing, and referrer policy.

Do not configure secrets with `VITE_`: these values are public in the generated bundle.

## Supabase

1. Verify the target project and apply all files in `supabase/migrations/` using the Supabase CLI.
2. Provision the first `super_admin` as the project owner using the procedure in [README.md](README.md#first-administrator). Do not create a shared/default admin login.
3. In Supabase Auth → URL Configuration, set Site URL to the current deployment origin and add `${VITE_APP_URL}/auth` to the allowed redirect URLs. Remove the retired `greeting-project-g9mk.bolt.host` URL from Site URL and the redirect allowlist.
4. Keep the Reset Password email template on `{{ .ConfirmationURL }}` or make customized templates use `{{ .RedirectTo }}`. Remove any hard-coded previous Site URL from the template.
5. Configure database backups and monitor Auth, Edge Function, and database logs without logging credentials or full payment payloads.

## Mobile money payments

Deploy the two Edge Functions only after the merchant has provider credentials and a verified production callback URL:

```sh
supabase functions deploy process-payment
supabase functions deploy payment-webhook
supabase functions deploy send-sms
```

Set these Edge Function secrets in the Supabase project:

```sh
supabase secrets set ARIFPAY_API_KEY=... ARIFPAY_API_URL=... ARIFPAY_WEBHOOK_SECRET=... PUBLIC_APP_URL=https://your-domain.example ALLOWED_ORIGINS=https://your-domain.example
# Optional SMS gateway secrets (never put SMS keys in VITE_* variables):
supabase secrets set SMS_API_URL=https://... SMS_API_KEY=... SMS_SENDER=MUDAYHUB
```

Use the provider URL issued for this merchant. Generate `ARIFPAY_WEBHOOK_SECRET` with a cryptographically secure random generator and use the same secret for both functions. `payment-webhook` verifies `x-webhook-token` / `Authorization: Bearer` headers first and falls back to `?token=` over HTTPS; avoid logging query strings in hosting and edge logs. A payment is pending until the callback token, nonce, status, and amount all match its server-side payment record.

The provider documents an asynchronous callback and transaction states; validate the exact sandbox and production payloads with the merchant account before launch. Card payments are unavailable; do not collect card data in the app.

## Release checks

- Confirm migrations and RLS policies are applied in the production project.
- Confirm no admin account or credentials are embedded in source, docs, or build output.
- Confirm payment configuration is complete, or leave mobile money disabled by omitting the Edge Function secrets.
- Check the site at narrow mobile widths and desktop widths, including the theme switch, keyboard navigation, and safe-area bottom navigation.
- Verify Auth recovery links and production redirects before inviting customers.
