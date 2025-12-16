# Timelly — School Management SaaS (Version 1)

A lightweight, multi-tenant school management system built with Next.js, TypeScript, Prisma, and SQLite. Designed to run smoothly on low-end hardware—no Docker, Redis, or heavy infrastructure required.

## Project Overview

Timelly is a complete school management SaaS platform that enables:
- **Multi-tenant architecture** with strict data isolation
- **Digital admissions** with document uploads and status tracking
- **Attendance management** with real-time summaries
- **Homework & assignments** with material uploads and submissions
- **News feed** for daily school updates
- **Parent–Teacher chat** (username-based, secure)
- **Marks & report cards** with PDF downloads
- **Workshop & event registration**
- **Fee payments & invoices**
- **Certificate requests** (bonafide, TC, conduct)

## Tech Stack

- **Next.js 14** (App Router) with TypeScript
- **Prisma ORM** with SQLite (local development)
- **JWT authentication** stored in HTTP-only cookies
- **bcrypt** for password hashing
- **libphonenumber-js** for strict Indian mobile number validation
- **pdfkit** for PDF report generation
- **Local file uploads** (`/public/uploads`)

## Getting Started

### Prerequisites

- Node.js 18+ installed
- npm or yarn package manager

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set environment variables:**
   Create a `.env` file in the root directory:
   ```env
   DATABASE_URL="file:./dev.db"
   JWT_SECRET="your-strong-secret-key-change-in-production"
   ```

3. **Initialize database:**
   ```bash
   # Windows PowerShell
   $env:DATABASE_URL="file:./dev.db"
   npx prisma generate
   npx prisma db push
   ```

   ```bash
   # Linux/Mac
   export DATABASE_URL="file:./dev.db"
   npx prisma generate
   npx prisma db push
   ```

4. **Seed superadmin:**
   ```bash
   npm run seed
   ```
   Default credentials:
   - Username: `superadmin`
   - Password: `superadmin123`

5. **Start development server:**
   ```bash
   npm run dev
   ```

6. **Access the application:**
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Authentication & OTP Flow

### JWT Authentication

- JWT payload: `{ userId, role, tenantId }`
- Stored in HTTP-only cookies (secure, not accessible via JavaScript)
- Token expires after 7 days (configurable)

### OTP System (Mock SMS)

**Important:** OTP codes are printed to the server console—no external SMS provider is used.

**OTP Specifications:**
- **Length:** 6 digits
- **Expiry:** 10 minutes (increased from 5 minutes for better UX)
- **Max attempts:** 5 per OTP
- **Resend:** Allowed (generates new OTP)
- **Storage:** In-memory Map (no Redis required)
- **Phone validation:** Only valid Indian mobile numbers accepted
- **Format:** Normalized to E.164 format (`+91XXXXXXXXXX`)
- **Response:** Masked phone number (e.g., `+91-XXXXX-4321`)

**OTP Flow:**
1. User requests OTP via `/api/timelly/otp/send` with username
2. Server generates 6-digit code and prints to console
3. User enters OTP via `/api/timelly/otp/verify`
4. On successful verification, user can set password (onboarding) or reset password

## Roles & Permissions

### Roles

- **superadmin:** Can create schools (tenants), view all tenants
- **school_admin:** Full access to their tenant (classes, students, teachers, parents, news, admissions)
- **teacher:** Can manage homework, attendance, marks for assigned classes
- **parent:** Can view child's data, download reports, chat with teachers, pay fees, request certificates
- **student:** Can view homework, attendance, marks, news

### Tenant Isolation (Critical)

- Every tenant-scoped table includes `tenantId`
- All Prisma queries derive `tenantId` from JWT (never from request body)
- Superadmin can see all tenants; all other roles are isolated to their tenant
- Example query:
  ```typescript
  const scope = tenantScope(user);
  const students = await prisma.student.findMany({
    where: { ...scope }
  });
  ```

## Onboarding Flow

1. **Superadmin creates school:**
   - Creates tenant with school name, code, admin username, and Indian mobile number
   - School admin user is created (onboarding pending)

2. **School admin onboarding:**
   - Visit `/timelly/onboard`
   - Enter username
   - Click "Send OTP" (code printed to server console)
   - Enter OTP and set password
   - Login at `/timelly/login`

3. **Teacher/Parent onboarding:**
   - School admin creates teacher/parent with username and Indian mobile
   - Teacher/parent visits `/timelly/onboard`
   - Follows same OTP + password flow

4. **After onboarding:**
   - Users log in with username + password only
   - No OTP required for regular login

## Parent–Teacher Chat (Username-Based)

**Important:** Chat uses **usernames**, not internal database IDs, for better UX.

### Features

- **Username-based:** Parents select teachers by username, teachers select parents by username
- **Secure:** Only parents and teachers of linked students can chat
- **Tenant isolation:** All chats are scoped to tenant
- **Clear display:** Messages show sender role and username

### How It Works

1. **Parent starts chat:**
   - Selects teacher username from dropdown
   - System verifies parent has children in teacher's classes
   - Creates/opens thread

2. **Teacher starts chat:**
   - Selects parent username from dropdown
   - System verifies teacher teaches parent's children
   - Creates/opens thread

3. **Messaging:**
   - Messages display as: `[role] username: message`
   - Threads show: `Parent username ↔ Teacher username`

### API Endpoints

- `GET /api/timelly/chat/threads` - List user's threads
- `POST /api/timelly/chat/threads` - Create thread (requires `parentUsername` and `teacherUsername`)
- `GET /api/timelly/chat/messages?threadId=...` - Get messages
- `POST /api/timelly/chat/messages` - Send message

## Student Report Download

Parents can download their child's reports as PDF.

### Features

- **PDF format:** Generated using pdfkit
- **Authorization:** Parents can only download their own child's reports
- **Content:** Includes school name, student details, attendance summary, marks summary
- **Download:** Direct link in parent portal

### API Endpoint

- `GET /api/timelly/reports/student/:id` - Download PDF report
  - Requires authentication (parent, teacher, or school_admin)
  - Parents can only access their linked children's reports

## Key API Routes

### Authentication
- `POST /api/auth/login` - Login with username + password
- `POST /api/auth/logout` - Logout (clears cookie)
- `GET /api/auth/me` - Get current user

### OTP
- `POST /api/timelly/otp/send` - Send OTP (requires username)
- `POST /api/timelly/otp/verify` - Verify OTP (requires username, OTP, newPassword, purpose)

### Tenants (Superadmin only)
- `GET /api/timelly/tenants` - List all tenants
- `POST /api/timelly/tenants` - Create tenant

### Classes
- `GET /api/timelly/classes` - List classes
- `POST /api/timelly/classes` - Create class (school_admin only)

### Students
- `GET /api/timelly/students` - List students
- `POST /api/timelly/students` - Create student (school_admin only)

### Teachers
- `GET /api/timelly/teachers` - List teachers (school_admin, parent, teacher)
- `POST /api/timelly/teachers` - Create teacher (school_admin only)

### Parents
- `GET /api/timelly/parents` - List parents (school_admin, parent, teacher)
- `POST /api/timelly/parents` - Create parent (school_admin only)

### News
- `GET /api/timelly/news` - List news
- `POST /api/timelly/news` - Post news (multipart, supports image upload)

### Homework
- `GET /api/timelly/homework` - List homework
- `POST /api/timelly/homework` - Create homework (teacher, school_admin)
- `POST /api/timelly/homework/submit` - Submit homework (multipart, supports file upload)

### Attendance
- `GET /api/timelly/attendance` - List attendance records
- `POST /api/timelly/attendance` - Mark attendance (teacher, school_admin)
- `GET /api/timelly/attendance/summary?classId=...&month=YYYY-MM` - Get summary

### Marks
- `GET /api/timelly/marks` - List marks
- `POST /api/timelly/marks` - Add marks (teacher, school_admin)

### Reports
- `GET /api/timelly/reports/student/:id` - Download PDF report

### Chat
- `GET /api/timelly/chat/threads` - List threads
- `POST /api/timelly/chat/threads` - Create thread (username-based)
- `GET /api/timelly/chat/messages?threadId=...` - Get messages
- `POST /api/timelly/chat/messages` - Send message

### Events
- `GET /api/timelly/events` - List events
- `POST /api/timelly/events` - Create event (school_admin, teacher)
- `POST /api/timelly/events/register` - Register for event (parent, student)

### Fees
- `GET /api/timelly/fees/invoices` - List invoices (parent, school_admin)
- `POST /api/timelly/fees/invoices` - Create invoice (school_admin)
- `POST /api/timelly/fees/pay` - Record payment (parent)

### Certificates
- `GET /api/timelly/certificates` - List certificate requests
- `POST /api/timelly/certificates` - Request certificate (parent)
- `PATCH /api/timelly/certificates/:id` - Approve/reject (school_admin)

### Admissions
- `POST /api/timelly/admissions` - Submit admission (public, requires tenantCode)
- `GET /api/timelly/admissions` - List admissions (school_admin)
- `PATCH /api/timelly/admissions/:id/status` - Update status (school_admin)
- `GET /api/timelly/admissions/status?applicationId=...&phone=...` - Public status lookup

## UI Pages

- `/timelly/login` - Login page (all roles)
- `/timelly/onboard` - OTP + password setup (first-time users)
- `/timelly/admin` - Admin dashboard (superadmin or school_admin)
- `/timelly/teacher` - Teacher workspace
- `/timelly/parent` - Parent portal
- `/timelly/student` - Student portal
- `/timelly/admissions` - Public admission form

## End-to-End Workflow

1. **Superadmin login**
   - Login at `/timelly/login` with `superadmin/superadmin123`

2. **Create school (tenant)**
   - In admin dashboard, create school with name, code, admin username, admin phone
   - School admin user created (onboarding pending)

3. **School admin onboarding**
   - Visit `/timelly/onboard`
   - Enter username, request OTP (check server console)
   - Verify OTP and set password
   - Login at `/timelly/login`

4. **School admin setup**
   - Create classes
   - Add teachers (with Indian mobile numbers)
   - Add parents (with Indian mobile numbers)
   - Add students (link to classes and optionally to parents)
   - Post news (optional image upload)
   - Review and approve/reject admissions

5. **Teacher actions**
   - Login → `/timelly/teacher`
   - View assigned classes
   - Add homework (with material uploads)
   - Mark attendance
   - Add marks
   - Chat with parents (username-based)

6. **Parent portal**
   - Login → `/timelly/parent`
   - View child's homework, attendance, marks, news
   - Download child's report (PDF)
   - Register for events
   - Pay fees
   - Request certificates
   - Chat with teachers (username-based)

7. **Student portal**
   - Login → `/timelly/student`
   - View homework, attendance, marks, news
   - Register for events

## TypeScript

The project is fully written in TypeScript for type safety and better developer experience.

- All API routes use TypeScript (`.ts` files)
- All React components use TypeScript (`.tsx` files)
- Type definitions for Prisma models are auto-generated
- Custom types defined in `lib/auth.ts` and other helper files

## Known Limitations

- **SQLite:** Single-file database (not ideal for high concurrency, but perfect for low-end hardware)
- **Mock OTP:** OTP codes printed to console (no real SMS)
- **Local uploads:** Files stored in `/public/uploads` (not cloud storage)
- **No real-time:** Chat uses request/response model (no WebSockets)
- **Single server:** No horizontal scaling (by design for simplicity)

## Development Notes

- **Database:** SQLite file at `./dev.db` (ensure `DATABASE_URL` is set correctly)
- **Uploads:** Files saved to `public/uploads` (create directory if missing)
- **OTP:** Check server console for OTP codes during development
- **TypeScript:** Run `npx prisma generate` after schema changes
- **Password reset:** Use `/timelly/onboard` with `purpose: "forgot_password"` in OTP verify request

## Production Considerations

- Change `JWT_SECRET` to a strong, random value
- Use a proper database (PostgreSQL/MySQL) instead of SQLite for production
- Implement real SMS provider for OTP
- Use cloud storage for file uploads
- Add rate limiting for API endpoints
- Enable HTTPS
- Set secure cookie flags in production

See [PRODUCTION.md](PRODUCTION.md) for detailed deployment steps.

## License

Private project - All rights reserved.
