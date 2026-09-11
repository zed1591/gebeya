# 🔍 How to See Admin Panel in Account Page

## Step-by-Step Guide

### 1. Make Sure You're Logged In as Admin

**Test if you're admin:**
1. Open browser console (F12)
2. Paste this code:
```javascript
// Check if logged in and admin status
supabase.auth.getUser().then(({data}) => {
  console.log('Logged in as:', data.user?.email);
  
  supabase.from('admin_users').select('*').eq('user_id', data.user?.id).then(({data: admin}) => {
    console.log('Is Admin:', !!admin?.[0]);
    console.log('Admin details:', admin);
  });
});
```

**Expected output:**
```
Logged in as: zemedabeje19@gmail.com
Is Admin: true
Admin details: [{user_id: "...", role: "super_admin"}]
```

If `Is Admin: false`, you need to make yourself admin first.

---

### 2. Navigate to Account Page

1. Make sure you're logged in
2. Click "My Account" button in the header (top right)
3. OR go directly to: `http://localhost:5173/account`

---

### 3. Look for Admin Panel Tab

In the left sidebar, you should see:

```
┌─ Sidebar Menu ─────────┐
│ Overview               │
│ Your Orders            │
│ ★ Admin Panel  ← HERE │
│ Account Settings       │
│ Sign Out               │
└────────────────────────┘
```

**If you DON'T see "Admin Panel" tab:**
- You're not logged in as admin
- Check browser console for `isAdmin` value
- Run the script above to verify admin status

---

### 4. Click Admin Panel Tab

1. Click on "Admin Panel" in the sidebar
2. You should see:
   - Title: "Admin Panel"
   - Button: "Open Full Admin Dashboard"
   - Quick stats showing Total Orders, Pending, Delivered

---

## Troubleshooting

### Problem 1: "Admin Panel" tab not visible

**Solution:**
1. Open browser console (F12)
2. Type: `window.location.reload()`
3. Or clear cache and refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)

**Check if you're admin:**
```javascript
// Paste in console
const checkAdmin = async () => {
  const {data: {user}} = await supabase.auth.getUser();
  const {data: admin} = await supabase.from('admin_users').select('*').eq('user_id', user?.id);
  console.log('User:', user?.email);
  console.log('Admin status:', !!admin?.[0]);
  if (!admin?.[0]) {
    console.log('❌ NOT ADMIN - Need to add to admin_users table');
  } else {
    console.log('✅ IS ADMIN - Tab should be visible');
  }
};
checkAdmin();
```

### Problem 2: Getting "null" or not logged in

**Solution:**
1. Go to `/auth`
2. Login with: `zemedabeje19@gmail.com` / `123456`
3. After login, go to `/account`
4. Check sidebar for "Admin Panel" tab

### Problem 3: Build not updated

**Solution:**
```bash
# Stop the dev server (Ctrl+C)
# Rebuild
npm run build
# Restart dev server
npm run dev
```

---

## Quick Test Commands

**Test 1: Check if logged in**
```javascript
supabase.auth.getSession().then(d => console.log('Session:', d.data.session?.user?.email))
```

**Test 2: Check admin status**
```javascript
supabase.auth.getUser().then(async ({data}) => {
  const {data: admin} = await supabase.from('admin_users').select('*').eq('user_id', data.user?.id);
  console.log('Admin?', !!admin?.[0]);
});
```

**Test 3: Force check on Account page**
Open `/account` and paste in console:
```javascript
// This shows what the Account page sees
console.log('Current page pathname:', window.location.pathname);
console.log('User object:', window.user); // might be undefined
// Check React component state (if available)
```

---

## Expected Behavior

### For Admin Users (zemedabeje19@gmail.com):
✅ See "Admin Panel" tab in sidebar  
✅ Tab has shield icon  
✅ Can click to see admin content  
✅ Can click button to go to `/admin`  

### For Regular Users:
❌ Do NOT see "Admin Panel" tab  
✅ Only see: Overview, Your Orders, Account Settings  

---

## Still Not Working?

If you've tried everything above and still don't see it:

1. **Check the dev server is running:**
   ```bash
   npm run dev
   ```

2. **Clear browser completely:**
   - Clear all cookies for localhost
   - Clear cache
   - Close browser
   - Reopen and try again

3. **Check Account.tsx file directly:**
   Look for this line around line 160:
   ```typescript
   {isAdmin && (
     <button className="account-nav__item">
       <Shield size={18} />
       <span>Admin Panel</span>
     </button>
   )}
   ```

4. **Verify the build included the changes:**
   ```bash
   grep -n "Admin Panel" src/pages/Account.tsx
   ```
   Should show the line numbers where "Admin Panel" appears

---

## What You Should See

When logged in as admin and on `/account` page:

```
My Account Page
┌──────────────────────────────────────────────────┐
│ [Avatar]                                         │
│ zemedabeje19                     ┌─────────────┐│
│ zemedabeje19@gmail.com           │             ││
│                                  │             ││
│ ┌─ Navigation ─────────────┐    │   Content   ││
│ │ Overview                 │    │    Area     ││
│ │ Your Orders              │    │             ││
│ │ ★ Admin Panel  ← HERE!   │    │             ││
│ │ Account Settings         │    │             ││
│ │ Sign Out                 │    │             ││
│ └──────────────────────────┘    └─────────────┘│
└──────────────────────────────────────────────────┘
```

---

**Still need help?** Provide:
1. Screenshot of your Account page
2. Console output from the test commands above
3. Browser console errors (if any)
