# Gebeya Marketplace 🇪🇹

> **Premier Ethiopian Multi-Vendor E-Commerce Platform**  
> Connecting local artisans, farmers, and weavers with Ethiopian households and the global Diaspora.

---

## 📖 Table of Contents
1. [Overview & Highlights](#-overview--highlights)
2. [Tech Stack & Architecture](#-tech-stack--architecture)
3. [Multi-User Concurrency & Data Integrity](#-multi-user-concurrency--data-integrity)
4. [Payment Systems & Local Gateways](#-payment-systems--local-gateways)
5. [Ethiopian Market Specializations](#-ethiopian-market-specializations)
6. [Roles & Permissions](#-roles--permissions)
7. [Application Routes](#-application-routes)
8. [Getting Started & Local Development](#-getting-started--local-development)
9. [Testing & Production Deployment](#-testing--production-deployment)
10. [Test Credentials & Verification](#-test-credentials--verification)

---

## 🌟 Overview & Highlights

Gebeya is an enterprise-grade multi-vendor marketplace tailored specifically for the Ethiopian commerce ecosystem. It bridges the gap between traditional Ethiopian craftspeople and modern digital buyers worldwide.

- **Curated Cultural Categories:** Yirgacheffe & Sidama Wild Coffee, Handwoven Habesha Kemis, Traditional Jebena & Mesob Handicrafts, Highland Organic Spices, Highland Leather, Axumite Jewelry, Illuminated Canvas Art, and Acoustic Instruments.
- **Multilingual Support:** English, Amharic (አማርኛ), and Afaan Oromoo.
- **Multi-Currency Engine:** Ethiopian Birr (ETB), US Dollar (USD), Euro (EUR), and British Pound (GBP) with live exchange conversion.
- **Progressive Web App (PWA):** Offline service worker caching, home-screen installable manifest, and instant mobile touch interactions.

---

## 🏗️ Tech Stack & Architecture

- **Frontend:** React 19, TypeScript 5.8, Vite 8, React Router 7.
- **Design System:** Custom CSS design system with CSS Variables, responsive fluid typography (`clamp()`), and Light/Dark themes.
- **Icons:** Lucide React.
- **Backend & Database:** Supabase (PostgreSQL 15), Supabase Auth, Row Level Security (RLS), Supabase Storage.
- **Serverless & Edge:** Supabase Deno Edge Functions (`process-payment`, `payment-webhook`).
- **Testing:** Vitest with jsdom testing library.

---

## 🛡️ Multi-User Concurrency & Data Integrity

When thousands of buyers browse and purchase products concurrently, Gebeya enforces strict transactional isolation:

### 1. Atomic Row-Level Locking (`FOR UPDATE`)
- **Stock Exhaustion Prevention:** All checkouts are handled inside PostgreSQL via the `create_checkout_order` stored procedure (`SECURITY DEFINER`).
- When multiple users attempt to purchase the final item of a product simultaneously, PostgreSQL locks the product row (`SELECT ... FOR UPDATE`).
- The first transaction decrements the stock safely. The subsequent transaction encounters `stock < quantity` and cleanly raises an `insufficient_stock` exception.
- Neither over-selling nor negative inventory can occur under high concurrency.

### 2. User-Scoped Shopping Carts
- Cart mutations (`addToCart`, `updateQuantity`, `removeFromCart`) enforce `user_id = auth.uid()` at both the client query and PostgreSQL RLS layers.
- One user's cart operations can never collide with or overwrite another user's session data.
- Unauthenticated visitors are prompted to sign in with redirect persistence to preserve their cart workflow.

### 3. Graceful Client Rate Limiting
- Built-in token-bucket rate limiter (`src/lib/rateLimiter.ts`) isolates limits per account identifier.
- Prevents brute-force auth requests while ensuring high concurrent legitimate customer operations remain smooth.

### 4. Resilient Session Management
- Auth state synchronization (`useAuth`) implements non-blocking session restoration with automatic retry and storage cleanup, preventing browser freezes during concurrent logins.

---

## 💳 Payment Systems & Local Gateways

Gebeya natively supports the Ethiopian domestic payment stack alongside international card gateways:

| Method | Provider | Channel | Description |
|---|---|---|---|
| **Telebirr** | Ethio Telecom / ArifPay | USSD `*127#` / App | Sandbox & live direct transfer integration with webhook verification. |
| **CBE Birr** | Commercial Bank of Ethiopia | Shortcode `847` / CBE App | Direct merchant push & SMS reference confirmation. |
| **M-PESA** | Safaricom Ethiopia | USSD `*8060#` | Real-time mobile wallet settlement. |
| **Diaspora Card** | Chapa / Stripe | Visa, Mastercard, Amex | Overseas Ethiopians can pay in USD/EUR for goods delivered to relatives in Addis Ababa. |
| **Cash on Delivery** | Internal Courier | Cash upon receipt | Pay in cash upon physical doorstep delivery. |

### Webhook Inbox & Asynchronous Reconciliation
- Supabase Edge Functions (`/functions/v1/payment-webhook`) verify inbound signatures from ArifPay and mobile networks.
- Once the webhook receives payment confirmation, the order transitions atomically from `pending` to `paid`, triggering vendor settlement credit and customer notifications.

---

## 🇪🇹 Ethiopian Market Specializations

1. **Granular Addis Ababa Address Hierarchy:**
   - Ethiopian cities do not utilize traditional postal codes.
   - The checkout form incorporates dedicated **Sub-City selectors** (Bole, Yeka, Kirkos, Arada, Nifas Silk, Lideta, Kolfe Keranio, Gullele, Akaky Kaliti, Lemi Kura), **Woredas**, and a mandatory **Landmark field** (*"Near Edna Mall"*, *"Behind Medhanialem"*).
2. **Telegram Shopping & Seller Bot:**
   - Direct integration allowing buyers to open pre-filled chats with vendors on Telegram for rapid order queries.
3. **Phone-First SMS Order Confirmation:**
   - Automated delivery of SMS order receipts and dispatch tracking codes directly to Ethiopian mobile numbers (+251 9XXXXXXXX).

---

## 👥 Roles & Permissions

- **Customer:**
  - Browse categorized catalogs, search, filter, and view product details.
  - Cart, wishlist, multi-language, multi-currency switching.
  - Real-time order tracking (`/order-tracking`) and downloadable PDF receipts.
- **Vendor:**
  - Dedicated storefront (`/vendor/:id`).
  - Vendor management console (`/vendor-dashboard`) with product uploads, inventory control, and sales analytics.
  - Escrow payouts and earnings ledger.
- **Admin:**
  - Access to `/admin` dashboard.
  - Platform metrics, vendor approval/suspension, product moderation, and order status updates.

---

## 🗺️ Application Routes

| Route | Description | Access |
|---|---|---|
| `/` | Interactive Hero Carousel, Featured Products, Categories | Public |
| `/products` | Filterable catalog with search, pricing, and ratings | Public |
| `/categories` | Categorized directory of Ethiopian goods | Public |
| `/product/:id` | Product specifications, stock status, reviews, Add to Cart | Public |
| `/bundles` | Value deals and paired product bundles | Public |
| `/cart` | User cart review and subtotal calculation | Authenticated / Guest |
| `/checkout` | 3-Step shipping, payment selection, and atomic order creation | Authenticated |
| `/order-tracking` | Real-time status lookup by tracking code | Public |
| `/account` | Profile, addresses, order history, and sign-out controls | Authenticated |
| `/auth` | Sign In, Sign Up, and password recovery | Public |
| `/become-vendor` | Vendor registration application | Authenticated |
| `/vendor-dashboard` | Storefront operations, inventory, and analytics | Vendor |
| `/admin` | Administrative controls and platform moderation | Admin |

---

## 🚀 Getting Started & Local Development

### 1. Prerequisites
- Node.js 18+ installed
- npm or yarn

### 2. Installation
```bash
git clone <repository-url>
cd gebeya

npm install
```

### 3. Environment Configuration
Create a `.env` or `.env.local` file in the root directory:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_ARIFPAY_API_KEY=your-arifpay-key
```

### 4. Start Development Server
```bash
npm run dev
```
Navigate to `http://localhost:5173`.

---

## 🧪 Testing & Production Deployment

### Run Unit & Integration Tests
```bash
npm test
```
*Executes all test suites via Vitest.*

### Build for Production
```bash
npm run build
```
*Runs `tsc` type-checking and builds optimized Vite bundle into `dist/`.*

### Preview Production Build
```bash
npm run preview
```

### Deploying Edge Functions to Supabase
```bash
supabase functions deploy process-payment
supabase functions deploy payment-webhook
```

---

## 🔑 Test Credentials & Verification

To verify the administrative and order management workflows in the application:

- **Admin Account Email:** `zemedabeje19@gmail.com`
- **Password:** `123456`
- **Role:** Administrator (registered in `admin_users` table)
- **Features Unlocked:**
  - Admin button visible in navigation header.
  - Access to `/admin` panel.
  - Order status management, vendor approval, and product moderation.
