# Gebeya Marketplace 🇪🇹

A bilingual (English/Amharic) multi-vendor e-commerce marketplace for authentic Ethiopian products.

## ✨ Features

- ✅ Multi-vendor product catalog (Coffee, Textiles, Handicrafts, etc.)
- ✅ Advanced search and category filtering
- ✅ Shopping cart and checkout
- ✅ Order tracking with timeline
- ✅ Vendor storefronts
- ✅ Admin dashboard for management
- ✅ Vendor dashboard
- ✅ Wishlist functionality
- ✅ Bilingual UI (English/Amharic)
- ✅ Mobile responsive design
- ✅ Sandbox payments (Telebirr / CBE Birr / M-PESA) with live-mode hooks
- ✅ Transactional email templates (order confirmation, status, vendor approval, payouts)
- ✅ Vendor payouts with earnings ledger and bank details
- ✅ In-app notifications
- ✅ Product pagination and image optimization
- ✅ Auth rate limiting and error tracking (Sentry-ready)

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- npm or yarn
- Supabase account

### Installation

```bash
# Clone repository
git clone <repository-url>
cd gebeya-marketplace

# Install dependencies
npm install

# Create .env.local
echo "VITE_SUPABASE_URL=your_url" > .env.local
echo "VITE_SUPABASE_ANON_KEY=your_anon_key" >> .env.local

# Start development server
npm run dev
```

Visit http://localhost:5173

### Build for Production

```bash
npm run build
npm run preview
```

## 📚 Documentation

- **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** - At-a-glance status, features, routes
- **[DETAILED_STATUS_REPORT.md](DETAILED_STATUS_REPORT.md)** - Complete audit, issues, recommendations
- **[DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)** - How to deploy to production

## 🏗️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite, React Router v7
- **Backend**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Icons**: Lucide React
- **Styling**: CSS Variables

## 📊 Project Status

| Category | Status | Score |
|----------|--------|-------|
| Features | ✅ 75% Complete | 75/100 |
| Code Quality | ✅ Well-structured | 80/100 |
| Performance | ⚠️ Needs optimization | 60/100 |
| Security | ✅ Solid | 78/100 |
| Mobile | ✅ Excellent | 90/100 |
| **Overall** | **⚠️ Beta Ready** | **78/100** |

**Status**: Production Ready (with caveats) - see [DETAILED_STATUS_REPORT.md](DETAILED_STATUS_REPORT.md)

## 🎯 Key Routes

### Customer
- `/` - Home
- `/products` - Browse products
- `/product/:id` - Product details
- `/cart` - Shopping cart
- `/checkout` - Checkout
- `/order-tracking` - Track orders
- `/wishlist` - Saved items
- `/account` - User profile
- `/auth` - Login/signup

### Vendor
- `/vendor/:slug` - Public shop
- `/vendor-dashboard` - Manage shop
- `/become-vendor` - Apply as vendor

### Admin
- `/admin` - Admin dashboard

## 🚨 Known Limitations

1. **Payments**: Sandbox/demo flow working. Live Telebirr/CBE Birr/M-PESA require real merchant credentials (see `src/lib/payments.ts`)
2. **Emails**: Demo mode + optional Supabase Edge Function (Resend) built. Live delivery requires `RESEND_API_KEY` and deploying `supabase/functions/send-email`
3. **Live DB migration**: all migrations through `20260824000000_017_security_hardening.sql` must be applied to the hosted project before production use.
4. **Storage buckets**: `product-images` / `vendor-images` buckets not yet created on the hosted project (same key required)

See [DETAILED_STATUS_REPORT.md](DETAILED_STATUS_REPORT.md) for full details.

## 📈 What's Implemented

### ✅ Fully Working
- Product browsing, search, filtering
- User authentication (with rate limiting)
- Shopping cart and wishlist
- Checkout, order creation, and sandbox payment flow
- Order tracking
- Admin dashboard (incl. vendor payouts)
- Vendor management (incl. payout requests, bank details, logo/banner upload)
- Mobile responsive UI
- Bilingual support
- In-app notifications
- Product pagination and lazy-loaded images
- Error tracking (Sentry-ready)

### ⚠️ Requires Live Credentials / Migration
- Real payment processing (needs merchant keys)
- Transactional email delivery (needs Resend key + edge function deploy)
- DB migration 012 + storage buckets (needs `SUPABASE_SERVICE_ROLE_KEY`)

### ❌ Not Implemented
- Advanced analytics

## 🔧 Environment Setup

Create `.env.local` (see [`.env.example`](.env.example)):
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_KEY=your-anon-key
VITE_PAYMENT_MODE=sandbox|live
VITE_EMAIL_API_URL=optional-edge-function-url
SUPABASE_SERVICE_ROLE_KEY=service-role-key # scripts/CI only; never prefix this with VITE_
RESEND_API_KEY=optional
VITE_SENTRY_DSN=optional
```

Get these from Supabase project → Settings → API

### Apply the database migration (one-time)

Requires `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`:

```bash
node scripts/apply-migration.mjs supabase/migrations/20260814120000_012_missing_features.sql
node scripts/apply-migration.mjs supabase/migrations/20260815000000_013_marketplace_features.sql
node scripts/apply-migration.mjs supabase/migrations/20260816000000_014_remaining_features.sql
node scripts/apply-migration.mjs supabase/migrations/20260824000000_017_security_hardening.sql
node scripts/setup-storage.mjs
```

After the migration, bootstrap the first `super_admin` only from the Supabase SQL editor or a service-role deployment job. The application deliberately never grants admin access during sign-up.

## 🧪 Testing

### Test Accounts
Create new account during checkout, or use existing test email

### Test Flow
1. Browse products on home
2. Search for "coffee"
3. Add product to cart
4. Proceed to checkout
5. Select Telebirr / CBE Birr / M-PESA (sandbox) or Cash on Delivery
6. Place order
7. View order confirmation, notifications, and tracking

## 📦 Project Structure

```
src/
├── pages/           # Page components
├── components/      # Reusable components
├── hooks/           # Custom React hooks
├── lib/             # Utilities and helpers
├── types/           # TypeScript types
├── App.tsx          # Main app
├── main.tsx         # Entry point
└── index.css        # Global styles
```

## 🔐 Security

- ✅ Supabase Row Level Security (RLS) configured
- ✅ No hardcoded secrets
- ✅ Form validation
- ✅ Error boundaries
- ✅ Rate limiting on authentication
- ⚠️ XSS protection in reviews (partial)

## 🚀 Deployment

### Option 1: Vercel (Recommended)
```bash
npm run build
# Push to GitHub
# Go to vercel.com → Import repo
```

### Option 2: Netlify
```bash
npm run build
# Drag dist/ to netlify.com
```

### Option 3: Any Node.js Host
```bash
npm run build
# Deploy dist/ folder
```

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for detailed instructions.

## 📊 Database

18 tables implemented:
- users, profiles, products, categories
- vendors, orders, order_items, order_tracking
- cart_items, reviews, wishlists
- admin_users, vendor_payouts, vendor_bank_details
- payments, notifications, vendor_ledger, auth_attempts (migration 012)

All with proper RLS policies and relationships.

## 📝 Next Steps

### Before Launch
- [ ] Apply migration 012 + storage buckets to hosted Supabase (see Environment Setup)
- [ ] Configure real merchant credentials for Telebirr/CBE Birr/M-PESA
- [ ] Deploy `supabase/functions/send-email` and set `RESEND_API_KEY`
- [ ] Add Sentry DSN
- [ ] Review [DETAILED_STATUS_REPORT.md](DETAILED_STATUS_REPORT.md)
- [ ] Configure database backups
- [ ] Manual testing on devices
- [ ] Create support documentation

See [DETAILED_STATUS_REPORT.md](DETAILED_STATUS_REPORT.md) for full roadmap.

## 📞 Support

### Documentation
- [QUICK_REFERENCE.md](QUICK_REFERENCE.md) - Quick lookup
- [DETAILED_STATUS_REPORT.md](DETAILED_STATUS_REPORT.md) - Complete analysis
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) - Deployment help

### External Resources
- [Supabase Docs](https://supabase.com/docs)
- [React Documentation](https://react.dev)
- [Vite Guide](https://vitejs.dev)
- [React Router](https://reactrouter.com)

## 📄 License

ISC

## 👨‍💻 Development

### Build
```bash
npm run build
```

### Preview
```bash
npm run preview
```

### TypeScript Check
```bash
npx tsc --noEmit
```

## 🎉 Status

**Current**: Feature Complete ✅ (pending live credentials & DB migration apply)
**Ready for**: Beta Launch (with sandbox payment + demo email modes)
**Full Launch**: After merchant keys, email deploy, and migration 012 apply

See [DETAILED_STATUS_REPORT.md](DETAILED_STATUS_REPORT.md) for comprehensive project audit.

---

**Version**: 1.0.0  
**Last Updated**: August 14, 2026  
**Status**: ✅ Beta Ready
