# 🐛 Debug Admin Panel Visibility

## Quick Test

1. **Start dev server:**
   ```bash
   npm run dev
   ```

2. **Login as admin:**
   - Go to: http://localhost:5173/auth
   - Email: `zemedabeje19@gmail.com`
   - Password: `123456`
   - Click "Sign In"

3. **Go to Account page:**
   - Click "My Account" in header
   - OR go to: http://localhost:5173/account

4. **Open browser console (F12)**

5. **Paste this code to check admin status:**
   ```javascript
   // Check what useAuth returns
   console.log('Checking admin status...');
   
   // Get current auth state
   supabase.auth.getUser().then(async ({data}) => {
     console.log('✓ Logged in as:', data.user?.email);
     console.log('✓ User ID:', data.user?.id);
     
     // Check admin table
     const {data: adminCheck} = await supabase
       .from('admin_users')
       .select('*')
       .eq('user_id', data.user?.id);
     
     console.log('✓ Admin query result:', adminCheck);
     console.log('✓ Is Admin?', !!adminCheck?.[0]);
     
     if (adminCheck?.[0]) {
       console.log('✅ YOU ARE ADMIN - Tab should be visible!');
       console.log('👀 Look for "Admin Panel" in the left sidebar');
     } else {
       console.log('❌ NOT ADMIN - Tab will be hidden');
     }
   });
   ```

## Expected Console Output:

```
✓ Logged in as: zemedabeje19@gmail.com
✓ User ID: ab769ed0-85d3-4d6d-96d2-59d00a7f0a80
✓ Admin query result: [{user_id: "ab769ed0-85d3-4d6d-96d2-59d00a7f0a80", role: "super_admin"}]
✓ Is Admin? true
✅ YOU ARE ADMIN - Tab should be visible!
👀 Look for "Admin Panel" in the left sidebar
```

## What the Sidebar Should Look Like:

```
┌─────────────────────────┐
│ [User Avatar]          │
│ zemedabeje19           │
│ zemedabeje19@gmail.com │
├─────────────────────────┤
│ ⚙️  Overview           │
│ 📦 Your Orders         │
│ 🛡️  Admin Panel  ← HERE│  <-- Should be visible!
│ 👤 Account Settings    │
│ 🚪 Sign Out            │
└─────────────────────────┘
```

## If You DON'T See "Admin Panel" Tab:

### Option 1: Force Refresh
```bash
# Windows/Linux
Ctrl + Shift + R

# Mac
Cmd + Shift + R
```

### Option 2: Clear Cache
1. Open DevTools (F12)
2. Right-click the refresh button
3. Click "Empty Cache and Hard Reload"

### Option 3: Restart Dev Server
```bash
# Stop current server (Ctrl+C)
npm run dev
```

### Option 4: Check React is rendering correctly
Paste in console while on `/account` page:
```javascript
// Check if the condition is working
console.log('Current pathname:', window.location.pathname);

// Try to find the Admin Panel button in DOM
const adminButton = Array.from(document.querySelectorAll('button'))
  .find(btn => btn.textContent?.includes('Admin Panel'));

if (adminButton) {
  console.log('✅ Admin Panel button EXISTS in DOM!');
  console.log('Button element:', adminButton);
  console.log('Is visible?', adminButton.offsetParent !== null);
} else {
  console.log('❌ Admin Panel button NOT in DOM');
  console.log('This means isAdmin is false in the component');
}
```

## Visual Guide

### 1. Login Page
![Login as admin]
- Email: zemedabeje19@gmail.com
- Password: 123456

### 2. Click "My Account"
![Header with My Account button]
- Top right corner
- White button

### 3. Look at Sidebar
![Sidebar with Admin Panel tab]
- Left side of page
- Between "Your Orders" and "Account Settings"
- Has shield icon 🛡️

### 4. Click Admin Panel Tab
![Admin Panel content]
- Shows "Admin Panel" heading
- Has "Open Full Admin Dashboard" button
- Shows quick stats

## Still Not Seeing It?

Try this nuclear option:
```bash
# 1. Stop dev server
Ctrl+C

# 2. Clear node modules and rebuild
rm -rf node_modules dist
npm install
npm run build

# 3. Start fresh
npm run dev

# 4. Open in INCOGNITO/PRIVATE window
# 5. Login again
# 6. Go to /account
```

## Or Add Temporary Debug Output

Add this to Account.tsx temporarily (line 187, after the nav starts):

```typescript
{/* TEMPORARY DEBUG */}
<div style={{padding: '1rem', background: 'yellow', margin: '1rem'}}>
  <strong>DEBUG:</strong> isAdmin = {isAdmin ? 'TRUE ✅' : 'FALSE ❌'}
</div>
```

This will show you exactly what `isAdmin` is in the component.

## Contact Me If Still Not Working

Provide:
1. Screenshot of Account page
2. Console output from the debug script above
3. Output of: `grep -n "isAdmin" src/pages/Account.tsx`
