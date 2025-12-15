# Timelly — School Management SaaS (Next.js + SQLite)

A lightweight, single Next.js app using Prisma + SQLite. No Docker, no external services. OTP is mocked and printed to the server terminal.

## Stack
- Next.js (App Router) + React
- Prisma ORM with SQLite
- JWT auth stored in HTTP-only cookies
- bcrypt for password hashing
- libphonenumber-js for strict Indian mobile validation
- pdfkit for student reports
- Local uploads saved under `public/uploads`

## Getting Started
1. Install deps:
   ```bash
   npm install
   ```
2. Set env vars (or export before commands):
   - `DATABASE_URL="file:./dev.db"`
   - `JWT_SECRET="<strong-secret>"`
3. Push Prisma schema and generate client:
   ```bash
   set DATABASE_URL="file:./dev.db"
   npx prisma db push
   ```
4. Seed superadmin:
   ```bash
   npm run seed
   # username: superadmin
   # password: superadmin123
   ```
5. Run the dev server:
   ```bash
   npm run dev
   ```

## Auth & OTP Flow
- JWT payload: `{ userId, role, tenantId }`, stored as HTTP-only cookie.
- OTP:
  - Only Indian numbers accepted; normalized to E.164.
  - 6 digits, expires in 5 minutes, 5 attempts max, resend allowed.
  - Stored in in-memory map (no Redis). Codes are printed to the server console.
  - Masked number returned (e.g., `+91-XXXXX-4321`).

## Onboarding
1. Superadmin creates a school/tenant with admin username + mobile.
2. Admin visits `/timelly/onboard`, requests OTP, verifies, and sets password.
3. Admin can create teachers and parents with Indian mobile numbers; they also complete onboarding via `/timelly/onboard` with their username (OTP printed to server).
4. After onboarding, users log in with username + password at `/timelly/login`.

## Key API Routes
- Auth: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- OTP: `POST /api/timelly/otp/send`, `POST /api/timelly/otp/verify`
- Tenants: `GET/POST /api/timelly/tenants` (superadmin only)
- Classes: `GET/POST /api/timelly/classes` (tenant-scoped)
- Teachers: `GET/POST /api/timelly/teachers`
- Parents: `GET/POST /api/timelly/parents`
- Students: `GET/POST /api/timelly/students` (optional parent linking)
- News: `GET/POST /api/timelly/news` (uploads saved to `/public/uploads`)
- Homework: `GET/POST /api/timelly/homework`
- Attendance: `GET/POST /api/timelly/attendance`
- Marks: `GET/POST /api/timelly/marks`
- Report PDF: `GET /api/timelly/reports/student/:id`

## Multi-Tenant Rules
- Every tenant-scoped table includes `tenantId`.
- All Prisma queries derive `tenantId` from the JWT, never from the request body.

## Minimal UI
- `/timelly/login` — login for all roles.
- `/timelly/onboard` — admin OTP + password setup.
- `/timelly/admin` — superadmin (create tenants) or school admin (classes, students, news).
- `/timelly/teacher`, `/timelly/parent`, `/timelly/student` — light dashboards.
- `/timelly/admissions` — public admission form (school code required).

## End-to-End Workflow
1) Superadmin login  
   - Go to `/timelly/login` and sign in with the seeded superadmin (`superadmin/superadmin123`).
2) Create school (tenant)  
   - In the admin dashboard, create a school with `name`, `code`, `adminUsername`, `adminPhone` (Indian mobile required).  
   - This creates a school_admin user (onboarding pending).
3) School admin onboarding  
   - School admin opens `/timelly/onboard`, enters their username, hits “Send OTP” (code printed to server console), enters OTP + sets password.  
   - After success, they log in at `/timelly/login`.
4) School admin setup  
   - In `/timelly/admin`, create classes.  
   - Add teachers (optional class assignment) and parents (Indian mobiles required). Teachers/parents also complete onboarding via `/timelly/onboard` using their username.  
   - Add students (choose class, optionally link a parent).  
   - Post news (optional image uploaded to `public/uploads`).
   - Review admissions, approve/reject, and view uploaded documents.
5) Teacher actions  
   - Login → `/timelly/teacher`.  
   - View assigned classes, add homework, mark attendance, add marks.
6) Parent portal  
   - Login → `/timelly/parent`.  
   - View child homework, attendance, marks, news.
7) Student portal  
   - Login → `/timelly/student`.  
   - View homework, attendance, marks, news.
8) Reports  
   - Download student PDF: `GET /api/timelly/reports/student/:id` (tenant-scoped, requires authenticated role: school_admin/teacher/parent).
9) Forgot password  
   - Any user can reuse `/timelly/onboard` OTP verify with `purpose: "forgot_password"` (client needs to send that in the request body) to reset password.

## Notes
- OTP uses console output only—no SMS provider.
- Keep uploads small; stored locally at `/public/uploads`.
- For password resets, reuse the OTP verify endpoint with `purpose: "forgot_password"`.

