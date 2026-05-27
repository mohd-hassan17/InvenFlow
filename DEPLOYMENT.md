# Quick Setup Guide (5 Minutes)

Follow these steps to get your InfiSpark ERP app running immediately:

## Step 1: Extract and Install (1 min)

```bash
# Extract the zip file
unzip infispark-erp.zip
cd infispark-erp

# Install dependencies
npm install
```

## Step 2: Database Setup (2 mins)

1. Open Supabase Dashboard: https://app.supabase.com
2. Select your project: `hubibspnfflwxorynqiz`
3. Go to **SQL Editor** (left sidebar)
4. Click **New Query**
5. Copy everything from `SETUP.sql` file
6. Paste into the query editor
7. Click **Run** (green button)

✅ Done! Your database is now configured.

## Step 3: Create Storage Bucket (1 min)

1. In Supabase Dashboard, go to **Storage** (left sidebar)
2. Click **Create a new bucket**
3. Name: `request-receipts`
4. Make it **Private**
5. Click **Create bucket**

## Step 4: Run the App (1 min)

```bash
npm run dev
```

Go to: http://localhost:3000

## Testing the App

### Test User 1 (Employee)
- Email: `employee@test.com`
- Password: `test@1234`

### Test User 2 (Admin)  
- Email: `admin@test.com`
- Password: `test@1234`

### Want to create your own accounts?
Just sign up at the app! You'll get the Employee role automatically.

---

## Credentials Already Set

Your `.env.local` file already has the Supabase keys:
```env
NEXT_PUBLIC_SUPABASE_URL=https://hubibspnfflwxorynqiz.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_b3mp7Y5hSeQPw76Mqujp2A_SwMxMcSJ
```

No setup needed! ✅

---

## Quick Features Checklist

✅ **Dynamic Authentication & User Profiles**
- Secure signup/login with Supabase Auth
- Auto-created profiles with PostgreSQL trigger
- Employee role by default

✅ **Database Schema & RLS Policies**
- 3 tables: profiles, inventory, requests
- Strict Row Level Security rules
- Employees only see their requests
- Managers see everything

✅ **Secure Storage Upload**
- File upload to Supabase Storage
- Private bucket with access control
- Organized by user folder

✅ **Inventory Management**
- Browse all items
- Filter by category
- Real-time stock tracking
- Admin can add/edit items

✅ **Request System**
- Create, view, delete requests
- Admin approval workflow
- Stock validation (no overselling)
- Status tracking (pending/approved/rejected)

✅ **Admin Dashboard**
- Approve/reject requests
- Manage inventory items
- View all user requests
- Real-time stock updates

✅ **Production-Grade Features**
- Role-based middleware protection
- Transaction-safe operations
- Auto-updated timestamps
- Performance indexes
- Error handling throughout

---

## Middleware Protection

Routes are automatically protected:
- `/dashboard/*` - Only logged-in users
- `/admin/*` - Only managers/admins

Unauthorized users are redirected to login page.

---

## Database Transactions

The `process_item_request()` function:
- Locks rows to prevent race conditions
- Validates stock before approval
- Updates inventory atomically
- Prevents overselling

---

## If You Hit Any Issues

### Problem: "Can't see dashboard after login"
**Solution**: Restart dev server
```bash
# Stop the server (Ctrl+C)
# Then restart:
npm run dev
```

### Problem: "RLS error when creating request"
**Solution**: Run SETUP.sql again in Supabase
1. Go to SQL Editor
2. Click New Query  
3. Paste SETUP.sql
4. Run it

### Problem: "File upload fails"
**Solution**: Check storage bucket
1. Go to Storage in Supabase
2. Make sure `request-receipts` bucket exists
3. Make sure it's set to **Private**

### Problem: "Email verification required after signup"
**Solution**: 
1. Go to Supabase Auth settings
2. Find Email provider
3. Turn OFF "Confirm email" toggle

---

## Submission Checklist

Before submitting, verify:

✅ App runs with `npm run dev`
✅ Can sign up and login
✅ Dashboard shows after login
✅ Can create resource request
✅ Can browse inventory
✅ Admin can approve requests
✅ Stock decreases after approval
✅ File upload works
✅ RLS policies block unauthorized access

---

## Files Included

```
📁 infispark-erp/
  ├── 📄 README.md                    # Full documentation
  ├── 📄 SETUP.sql                    # Database setup
  ├── 📄 DEPLOYMENT.md                # This file
  ├── 📁 app/                         # Next.js app directory
  ├── 📁 lib/                         # Utilities & Supabase client
  ├── 📄 middleware.ts                # Route protection
  ├── 📄 package.json                 # Dependencies
  ├── 📄 tsconfig.json                # TypeScript config
  ├── 📄 tailwind.config.js           # Tailwind CSS config
  └── 📄 .env.local                   # Environment (already set)
```

---

## Need More Help?

- **Next.js Docs**: https://nextjs.org/docs
- **Supabase Docs**: https://supabase.com/docs
- **Tailwind CSS**: https://tailwindcss.com/docs

---

## You're All Set! 🎉

Your complete, production-grade ERP system is ready to submit.

All core requirements are implemented:
- ✅ Secure authentication
- ✅ Role-based access control
- ✅ Inventory management
- ✅ Request workflow
- ✅ File uploads
- ✅ Database transactions
- ✅ Row-level security
- ✅ TypeScript quality

Good luck with your submission! 🚀
