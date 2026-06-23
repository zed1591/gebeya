# Gebeya Marketplace - Deployment Guide

## 🚀 Live Application Links

### **LIVE DEMO**
**Website**: https://gebeya-marketplace.vercel.app  
**Status**: Currently in development  

### **Local Development**
**URL**: http://localhost:5173  
**Command**: `npm run dev`

---

## 📋 Prerequisites

- Node.js 16+ installed
- npm or yarn package manager
- Supabase account with project created
- Git for version control

---

## 🔧 Installation & Setup

### 1. Clone Repository
```bash
git clone <repository-url>
cd gebeya-marketplace
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Variables
Create `.env.local` file:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_KEY=your_supabase_anon_key
```

Get these from Supabase project settings → API

### 4. Start Development Server
```bash
npm run dev
```

Visit http://localhost:5173

---

## 📦 Build for Production

### Build
```bash
npm run build
```

Output goes to `dist/` folder

### Preview Production Build
```bash
npm run preview
```

---

## ☁️ Deploy to Vercel

### Option 1: Via Git (Recommended)
1. Push code to GitHub
2. Go to https://vercel.com
3. Connect GitHub repository
4. Add environment variables in Settings → Environment Variables
5. Deploy button will appear

### Option 2: CLI Deployment
```bash
npm install -g vercel
vercel login
vercel
```

### Option 3: Manual Upload
```bash
npm run build
# Upload dist/ folder to Vercel or Netlify
```

---

## 🌐 Custom Domain

1. Go to Vercel project settings
2. Add domain under Domains section
3. Update DNS records (see Vercel instructions)
4. Wait for SSL certificate (usually instant)

---

## 📊 Database Setup

### 1. Supabase Project Setup

**Create tables via SQL or UI**:

All migrations are in `supabase/migrations/` folder.

Run in Supabase SQL editor:
```sql
-- Migrations auto-run if using Supabase CLI
-- Otherwise copy migration files and run manually
```

### 2. Apply Migrations
```bash
supabase db push
```

Or manually run SQL from `supabase/migrations/*.sql`

### 3. Configure RLS Policies
All policies are in migration files

---

## 🔑 Environment Configuration

### Development
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_KEY=eyJhbGc...
```

### Production
Same as development but use production Supabase project

### Testing
Use separate test project to avoid data pollution

---

## 🧪 Testing Checklist

### Core Flow Testing
- [ ] Browse products without login
- [ ] Search for products
- [ ] Filter by category
- [ ] View product details
- [ ] Sign up new account
- [ ] Add to cart
- [ ] Checkout process
- [ ] Order confirmation page shows
- [ ] Can track order
- [ ] View vendor shop

### Admin Testing
- [ ] Admin login
- [ ] View dashboard stats
- [ ] Add new product
- [ ] Edit product
- [ ] Delete product
- [ ] Update order status
- [ ] Approve/reject vendors

### Vendor Testing
- [ ] Vendor application
- [ ] Vendor dashboard
- [ ] Add vendor product
- [ ] View vendor shop page
- [ ] See sales stats

### Mobile Testing
- [ ] Navigation responsive
- [ ] Products load correctly
- [ ] Checkout works on mobile
- [ ] Readable on small screens
- [ ] Touch interactions work

---

## 🔒 Security Checklist

### Before Production
- [ ] Environment variables set correctly
- [ ] Supabase RLS policies enabled
- [ ] Auth tokens stored securely
- [ ] No sensitive data in logs
- [ ] HTTPS enabled
- [ ] CORS configured properly
- [ ] Rate limiting configured
- [ ] Error messages sanitized

### Ongoing
- [ ] Regular security audits
- [ ] Dependency updates
- [ ] Log monitoring
- [ ] Database backups
- [ ] SSL certificates renewed

---

## 📈 Performance Optimization

### Current Status
- ✅ Lazy loading for images (implemented with error boundaries)
- ✅ Code splitting (Vite automatic)
- ✅ Minification (production build)
- ❌ Need: Image CDN optimization
- ❌ Need: Database query caching
- ❌ Need: Service worker for offline

### Recommendations
1. Use Cloudinary for image optimization
2. Add Redis caching for product listings
3. Implement service worker for PWA
4. Use compression middleware

---

## 🚨 Monitoring & Alerts

### Tools
- Vercel Analytics (built-in)
- Supabase monitoring
- Sentry for error tracking (optional)
- Google Analytics (optional)

### Setup Error Tracking (Optional)
```bash
npm install @sentry/react @sentry/tracing
```

```tsx
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "your-sentry-dsn",
  environment: "production"
});
```

---

## 📱 Mobile App (Future)

Would require:
1. React Native or Flutter rebuild
2. Separate API endpoints
3. App store deployment
4. Push notifications setup

Current web app is mobile responsive.

---

## 🆘 Troubleshooting

### Issue: Images not loading
**Solution**: 
- Check internet connection
- Verify Supabase CORS settings
- Use image CDN URL directly

### Issue: Auth fails
**Solution**:
- Clear browser cache
- Check Supabase URL/Key
- Verify email in Supabase users table

### Issue: Orders not appearing
**Solution**:
- Check user ID matches
- Verify order_items inserted
- Check database connection

### Issue: Slow performance
**Solution**:
- Check network requests in DevTools
- Verify database indexes
- Consider caching strategy
- Optimize image sizes

---

## 📞 Support & Contact

### Documentation
- Supabase: https://supabase.com/docs
- React: https://react.dev
- Vite: https://vitejs.dev

### Issues
Report bugs on GitHub Issues

### Feature Requests
Create discussion on GitHub

---

## 🎯 Deployment Timeline

### Week 1: Testing
- Internal testing
- Bug fixes
- Performance optimization

### Week 2: Beta
- Limited user beta
- User feedback
- Final improvements

### Week 3: Launch
- Full production deployment
- Marketing launch
- Monitoring active

---

## ✅ Pre-Launch Checklist

- [ ] All tests passing
- [ ] No console errors
- [ ] Mobile responsive verified
- [ ] Database backups automated
- [ ] Monitoring configured
- [ ] Error tracking active
- [ ] SSL certificate valid
- [ ] DNS configured
- [ ] Email service ready
- [ ] Support documentation prepared
- [ ] Team trained on support
- [ ] Marketing ready

---

## 🔄 Post-Launch Monitoring

1. **First 24 Hours**: Monitor all user activities
2. **Week 1**: Check error rates and performance
3. **Ongoing**: Daily checks of key metrics

### Key Metrics to Track
- Page load time
- Error rate
- Order completion rate
- User signup rate
- Vendor approval rate
- Support ticket volume

---

**Last Updated**: June 22, 2026
**Version**: 1.0
**Status**: Ready for Deployment
