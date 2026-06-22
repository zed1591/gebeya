# Gebeya - Ethiopian E-Commerce Platform

A modern, bilingual e-commerce platform showcasing authentic Ethiopian products.

## Features

### Product Catalog
- **10 Categories**: Coffee, Traditional Clothing, Handicrafts, Spices & Food, Leather Goods, Jewelry, Home Decor, Textiles, Musical Instruments, Art & Paintings
- **70+ Products** with detailed descriptions and pricing in ETB
- Search, filter, and sort functionality
- Grid/List view toggle

### User Features
- **Authentication**: Email/password signup and login via Supabase Auth
- **Shopping Cart**: Add/remove items, quantity management
- **Wishlist**: Save products for later
- **Product Reviews**: Rate and review products
- **Order Tracking**: Real-time status updates with timeline

### Payment Options
- Cash on Delivery (COD)
- Telebirr
- CBE Birr
- M-PESA

### Bilingual Support
- English
- Amharic (አማርኛ)

### Admin Dashboard
- Overview with stats (products, orders, revenue)
- Product management (add/edit/delete)
- Order management with status updates
- Category overview

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Inline CSS with CSS variables for theming
- **Backend**: Supabase (PostgreSQL, Auth, RLS)
- **Routing**: React Router v6

## Getting Started

### Prerequisites
- Node.js 18+
- Supabase account

### Installation

1. Clone the repository
```bash
git clone https://github.com/yourusername/gebeya.git
cd gebeya
```

2. Install dependencies
```bash
npm install
```

3. Create `.env` file with your Supabase credentials:
```
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

4. Run migrations in Supabase SQL editor to create tables

5. Start development server
```bash
npm run dev
```

### Build for Production
```bash
npm run build
```

## Project Structure

```
src/
├── components/     # Reusable UI components
│   ├── Header.tsx
│   └── Footer.tsx
├── hooks/          # React context providers
│   ├── useAuth.tsx
│   ├── useCart.tsx
│   ├── useLanguage.tsx
│   └── useWishlist.tsx
├── lib/            # Utilities and configurations
│   ├── i18n.ts     # Translations
│   └── supabase.ts # Supabase client
├── pages/          # Route components
│   ├── Home.tsx
│   ├── Products.tsx
│   ├── ProductDetail.tsx
│   ├── Cart.tsx
│   ├── Checkout.tsx
│   ├── Auth.tsx
│   ├── Account.tsx
│   ├── Wishlist.tsx
│   └── Admin.tsx
└── types/          # TypeScript types
    └── database.ts
```

## Database Schema

- `categories` - Product categories
- `products` - Product listings
- `profiles` - User profiles (extends auth.users)
- `cart_items` - Shopping cart
- `orders` - Customer orders
- `order_items` - Order line items
- `order_tracking` - Order status updates
- `reviews` - Product reviews
- `wishlists` - User wishlists
- `admin_users` - Admin access control

## License

MIT
