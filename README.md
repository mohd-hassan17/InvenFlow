# ⚡ InfiSpark ERP — Secure Inventory & Workspace Resource Manager

> Enterprise-grade mini-ERP built with Next.js 16, TypeScript, Supabase, and Tailwind CSS.  
> Internship Assignment — Application ID: ISP-2026-5641

---

## 📸 App Preview

![alt text](public/image.png)
![alt text](public/image-1.png)
![alt text](public/image-2.png)
![alt text](public/image-3.png)
![alt text](public/image-4.png)

---

## 🎯 What This App Does

Employees at a company can log in and request workspace resources — laptops, monitors, software licenses, peripherals. Managers review and approve or reject those requests. Admins manage the entire inventory and user roles. Every layer is secured with PostgreSQL Row-Level Security so users can only see and do exactly what their role permits.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Next.js 16 (App Router)               │
│                                                          │
│  /auth/login        →  Public route                     │
│  /auth/signup       →  Public route                     │
│  /dashboard         →  Role-based redirect              │
│  /dashboard/employee → Employee view (RLS enforced)     │
│  /dashboard/manager  → Manager view (RLS enforced)      │
│  /dashboard/admin    → Admin view   (RLS enforced)      │
└──────────────────────────┬──────────────────────────────┘
                           │
                    Supabase Client
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
   Auth (JWT)      PostgreSQL DB        Storage
   - Sign up       - profiles           - request-receipts
   - Sign in       - inventory            (private bucket)
   - Sessions      - requests           - /receipts/{uid}/*
                   - RLS policies
                   - process_item_request()
                   - generate-monthly-report (Edge Fn)
```

---

## 🔐 Security Architecture

### Row Level Security Policies

| Table | Employee | Manager | Admin |
|---|---|---|---|
| `profiles` | Read own | Read all | Read/Write all |
| `inventory` | Read only | Read only | Full CRUD |
| `requests` | Read/Insert own | Read/Update all | Full access |
| `storage` | Own folder only | Read all | Read all |

### Postgres Function — `process_item_request()`

The core transaction function that handles request approval/rejection with full safety:

```sql
-- Prevents race conditions with SELECT FOR UPDATE
-- Validates stock before deducting
-- Rolls back on any failure with custom error codes
-- Checks reviewer role inside the function (not just UI)
SELECT process_item_request(
  p_request_id := '...',
  p_reviewer_id := '...',
  p_action := 'approved'
);
```

Custom error codes thrown:
- `P0001` — invalid action
- `P0002` — reviewer not found
- `P0003` — unauthorized (not manager/admin)
- `P0004` — request not found
- `P0005` — already processed
- `P0006` — inventory item not found
- `P0007` — insufficient stock

---

## 🚀 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict, no `any`) |
| Styling | Tailwind CSS |
| Auth | Supabase Auth (email/password) |
| Database | Supabase PostgreSQL + RLS |
| Storage | Supabase Storage (private bucket) |
| Edge Functions | Supabase Edge Functions (Deno) |
| Deployment | Vercel |

---

## 📁 Project Structure

```
src/
├── app/
│   ├── auth/
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   └── dashboard/
│       ├── layout.tsx          ← Sidebar + auth guard
│       ├── page.tsx            ← Role-based redirect
│       ├── employee/page.tsx
│       ├── manager/page.tsx
│       └── admin/page.tsx
├── components/
│   ├── Sidebar.tsx
│   └── dashboards/
│       ├── EmployeeDashboard.tsx
│       ├── ManagerDashboard.tsx
│       └── AdminDashboard.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts           ← Browser client
│   │   ├── server.ts           ← Server client
│   │   └── middleware.ts       ← Session refresh
│   └── actions/
│       └── requests.ts         ← Submit & process requests
├── types/
│   ├── index.ts                ← App types
│   └── database.ts             ← Supabase generated types
└── proxy.ts                    ← Next.js 16 route middleware
```

---

## ⚙️ Setup & Installation

### 1. Clone and Install

```bash
git clone https://github.com/YOUR_USERNAME/infispark-erp.git
cd infispark-erp
npm install
```

### 2. Environment Variables

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 3. Database Setup

Run these SQL files in order in your Supabase SQL Editor:

```
1. schema.sql      ← Tables, enums, triggers
2. rls.sql         ← All RLS policies
3. functions.sql   ← process_item_request()
4. seed.sql        ← Sample inventory data
```

### 4. Storage Setup

In Supabase Dashboard → Storage → Create bucket:
- Name: `request-receipts`
- Visibility: **Private**

### 5. Generate TypeScript Types

```bash
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.ts
```

### 6. Run Development Server

```bash
npm run dev
# App available at http://localhost:3000
```

---

## 👤 User Roles

### Employee (default on signup)
- Browse available inventory with stock levels
- Submit resource requests with file attachment (receipt/proof)
- View own request history and status
- Cancel pending requests

### Manager
- All employee capabilities
- View all requests across the organization
- Approve or reject requests (calls `process_item_request` Postgres function)
- View receipts via signed URLs

### Admin
- All manager capabilities
- Add, edit, delete inventory items
- Change user roles
- Trigger monthly report via Edge Function

### Promote a user to Admin/Manager

```sql
UPDATE profiles
SET role = 'admin'   -- or 'manager'
WHERE id = 'USER_UUID_HERE';
```

---

## 🧪 Key Technical Decisions

**Why `SELECT FOR UPDATE`?**  
When multiple managers approve requests simultaneously, without row locking two approvals could both pass the stock check and double-deduct. `SELECT FOR UPDATE` locks the row for the duration of the transaction, preventing this.

**Why SECURITY DEFINER on the Postgres function?**  
The function needs to update inventory stock, but RLS doesn't allow employees to update inventory. Running with SECURITY DEFINER means it executes with the function owner's permissions while still doing its own role check internally — best of both worlds.

**Why a private Storage bucket?**  
Receipts may contain sensitive information. A private bucket means files are never publicly accessible — access requires a signed URL generated server-side, which only managers and admins can request.

---

## 🌐 Deployment

### Vercel (Recommended)

```bash
npm install -g vercel
vercel --prod
```

Set environment variables in Vercel dashboard under Project Settings → Environment Variables.

---

## 📊 Database Schema

```sql
-- Core tables
profiles     (id, full_name, role, avatar_url, created_at, updated_at)
inventory    (id, item_name, category, total_stock, available_stock, description)
requests     (id, employee_id, item_id, quantity, status, attachment_path,
              notes, reviewed_by, reviewed_at, created_at, updated_at)
```

---

## 📬 Edge Function — `generate-monthly-report`

```bash
# Returns last 30 days of requests as JSON
# Requires admin or manager JWT
curl https://YOUR_PROJECT.supabase.co/functions/v1/generate-monthly-report \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

Prepared for InfiSpark Technologies — Application ID: ISP-2026-5641
