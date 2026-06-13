# 🎓 EduTrack — Student Result Management System

A **production-ready**, full-stack web application for managing student academic records, marks, and results with role-based access control.

---

## 📌 Table of Contents

- [Project Overview](#-project-overview)
- [System Architecture](#-system-architecture)
- [Tech Stack](#-tech-stack)
- [Folder Structure](#-folder-structure)
- [Database Schema](#-database-schema)
- [Setup & Installation](#-setup--installation)
- [Environment Variables](#-environment-variables)
- [API Reference](#-api-reference)
- [Security Features](#-security-features)
- [Testing](#-testing)
- [Deployment](#-deployment)
- [Resume Description](#-resume-description)
- [Interview Questions](#-viva--interview-questions)

---

## 📝 Project Overview

EduTrack is a **full-stack SaaS-style school management system** built with React, Node.js, and MongoDB. It supports three distinct user roles — Admin, Teacher, and Student — each with a secure, role-specific dashboard and features.

### Key Highlights
- 🔐 JWT-based authentication with role-based access control (RBAC)
- 📊 Real-time grade & percentage auto-calculation
- 📄 PDF result card generation (jsPDF)
- 📈 Performance charts with Recharts
- 🔍 Search, filter, and paginate large datasets
- 🚦 Rate limiting, Helmet security headers, input sanitization
- 🌐 Production deployment ready (Render + Vercel)

---

## 🏗 System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT (React)                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────────┐  │
│  │  Login   │  │ Admin    │  │ Teacher  │  │ Student        │  │
│  │  Page    │  │ Panel    │  │ Panel    │  │ Dashboard      │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └───────┬────────┘  │
│       └─────────────┴─────────────┴────────────────┘           │
│                    Axios + JWT Auth Header                       │
└─────────────────────────────┬───────────────────────────────────┘
                               │ HTTPS
┌─────────────────────────────▼───────────────────────────────────┐
│                    API SERVER (Express.js)                        │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │               Middleware Pipeline                         │   │
│  │  Helmet → CORS → Rate Limit → Body Parser → Morgan        │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  Routes:                                                          │
│  POST   /api/auth/login         → Auth Controller                │
│  GET    /api/auth/me            → Auth Controller                │
│  GET    /api/students           → Student Controller             │
│  POST   /api/students           → Student Controller             │
│  GET    /api/subjects           → Subject Controller             │
│  GET    /api/results            → Result Controller              │
│  POST   /api/results            → Result Controller              │
│  PATCH  /api/results/:id/publish→ Result Controller              │
│  GET    /api/dashboard/:role    → Dashboard Controller           │
│                                                                   │
│  Middleware:                                                      │
│  authenticate → authorize(role) → validate → handler             │
└─────────────────────────────┬───────────────────────────────────┘
                               │ Mongoose ODM
┌─────────────────────────────▼───────────────────────────────────┐
│                     MongoDB Atlas                                 │
│  Collections: users, students, subjects, results                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🛠 Tech Stack

| Layer | Technology | Reason |
|-------|-----------|--------|
| Frontend | React 18 + Vite | Fast SPA, HMR dev experience |
| Styling | Tailwind CSS v3 | Utility-first, no runtime overhead |
| Charts | Recharts | Composable D3-based charts |
| PDF | jsPDF + autoTable | Client-side PDF generation |
| HTTP Client | Axios | Interceptors for JWT, error handling |
| Backend | Node.js + Express | Non-blocking I/O, large ecosystem |
| Database | MongoDB + Mongoose | Flexible schema, ODM with validation |
| Auth | JWT (jsonwebtoken) | Stateless, scalable authentication |
| Password | bcryptjs | Industry-standard hashing |
| Validation | express-validator | Declarative input validation |
| Security | Helmet, CORS, rate-limit | Defense-in-depth headers |
| Logging | Winston | Structured logs, multiple transports |

---

## 📂 Folder Structure

```
student-result-system/
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB connection
│   ├── controllers/
│   │   ├── auth.controller.js    # Login, logout, change-password
│   │   ├── user.controller.js    # Admin user/teacher management
│   │   ├── student.controller.js # Student CRUD
│   │   ├── subject.controller.js # Subject CRUD
│   │   ├── result.controller.js  # Marks entry, publish
│   │   └── dashboard.controller.js # Stats per role
│   ├── middleware/
│   │   ├── auth.js               # JWT verify + RBAC
│   │   ├── errorHandler.js       # Global error handler + AppError
│   │   └── validate.js           # express-validator chains
│   ├── models/
│   │   ├── User.js               # Auth account (admin/teacher/student)
│   │   ├── Student.js            # Academic profile
│   │   ├── Subject.js            # Subject with pass/max marks
│   │   └── Result.js             # Marks + computed grades
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── student.routes.js
│   │   ├── subject.routes.js
│   │   ├── result.routes.js
│   │   └── dashboard.routes.js
│   ├── utils/
│   │   ├── logger.js             # Winston logger
│   │   └── seed.js               # Dev seed script
│   ├── server.js                 # Express app entry point
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   └── common/
    │   │       ├── DashboardLayout.jsx  # Sidebar + topbar
    │   │       ├── UIComponents.jsx     # StatCard, Modal, Pagination…
    │   │       └── LoadingScreen.jsx
    │   ├── context/
    │   │   └── AuthContext.jsx          # Global auth state
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── admin/
    │   │   │   ├── AdminDashboard.jsx
    │   │   │   ├── StudentsPage.jsx
    │   │   │   ├── TeachersPage.jsx
    │   │   │   ├── SubjectsPage.jsx
    │   │   │   └── ResultsAdminPage.jsx
    │   │   ├── teacher/
    │   │   │   ├── TeacherDashboard.jsx
    │   │   │   ├── EnterMarksPage.jsx
    │   │   │   └── TeacherResultsPage.jsx
    │   │   └── student/
    │   │       ├── StudentDashboard.jsx
    │   │       ├── MyResultsPage.jsx
    │   │       └── ResultDetailPage.jsx
    │   ├── utils/
    │   │   ├── api.js                   # Axios instance + interceptors
    │   │   └── helpers.js               # PDF gen, formatters, grades
    │   ├── App.jsx                      # Router with protected routes
    │   ├── main.jsx                     # React entry point
    │   └── index.css                    # Tailwind + custom classes
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## 🗄 Database Schema

### User Collection
```json
{
  "_id": "ObjectId",
  "name": "String (2-100)",
  "email": "String (unique, indexed)",
  "password": "String (bcrypt, select: false)",
  "role": "enum: admin | teacher | student",
  "studentProfile": "ObjectId → Student",
  "assignedSubjects": ["ObjectId → Subject"],
  "isActive": "Boolean",
  "lastLogin": "Date",
  "passwordChangedAt": "Date",
  "createdAt": "Date",
  "updatedAt": "Date"
}
```

### Student Collection
```json
{
  "_id": "ObjectId",
  "user": "ObjectId → User (unique)",
  "rollNumber": "String (unique, uppercase)",
  "class": "String",
  "section": "String",
  "academicYear": "String (YYYY-YYYY)",
  "gender": "enum: Male | Female | Other",
  "dateOfBirth": "Date",
  "guardianName": "String",
  "guardianContact": "String",
  "address": "String",
  "isActive": "Boolean"
}
```

### Subject Collection
```json
{
  "_id": "ObjectId",
  "name": "String",
  "code": "String (unique, uppercase)",
  "class": "String",
  "maxMarks": "Number",
  "passMarks": "Number (auto: 35%)",
  "teacher": "ObjectId → User",
  "description": "String",
  "isActive": "Boolean"
}
```

### Result Collection
```json
{
  "_id": "ObjectId",
  "student": "ObjectId → Student",
  "examType": "enum: Unit Test 1 | Unit Test 2 | Mid-Term | Pre-Final | Final | Annual",
  "academicYear": "String",
  "class": "String",
  "section": "String",
  "marks": [{
    "subject": "ObjectId → Subject",
    "marksObtained": "Number",
    "maxMarks": "Number",
    "passMarks": "Number",
    "percentage": "Number (computed)",
    "grade": "enum: A+ | A | B+ | B | C | D | F (computed)",
    "isPassed": "Boolean (computed)",
    "remarks": "String"
  }],
  "totalMarksObtained": "Number (computed)",
  "totalMaxMarks": "Number (computed)",
  "overallPercentage": "Number (computed)",
  "overallGrade": "String (computed)",
  "isPassed": "Boolean (computed)",
  "enteredBy": "ObjectId → User",
  "isPublished": "Boolean",
  "publishedAt": "Date"
}
```
**Unique Index:** `{ student, examType, academicYear }` — prevents duplicate results.

---

## ⚙️ Setup & Installation

### Prerequisites
- Node.js v18+
- MongoDB Atlas account (or local MongoDB)
- npm or yarn

### Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm run seed   # Seed demo data (optional)
npm run dev    # Start dev server on :5000
```

### Frontend Setup
```bash
cd frontend
npm install
# Create .env.local if deploying separately:
# VITE_API_URL=https://your-backend.com/api
npm run dev    # Start on :3000
```

---

## 🔐 Environment Variables

### Backend `.env`
```
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/student_result_db
JWT_SECRET=minimum_32_character_random_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
ADMIN_SEED_PASSWORD=Admin@1234
```

---

## 📡 API Reference

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | Public | Login, returns JWT |
| GET | `/api/auth/me` | Any | Get own profile |
| PATCH | `/api/auth/change-password` | Any | Change password |
| POST | `/api/auth/logout` | Any | Logout (client clears token) |

### Students (Admin)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/students?page&limit&search&class` | List with pagination |
| GET | `/api/students/me` | Student own profile |
| GET | `/api/students/:id` | Single student |
| POST | `/api/students` | Create student + user account |
| PUT | `/api/students/:id` | Update student |
| DELETE | `/api/students/:id` | Soft deactivate |

### Results
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/results/my-results` | Student | Own published results |
| GET | `/api/results` | Admin/Teacher | All results with filters |
| POST | `/api/results` | Admin/Teacher | Enter marks |
| PUT | `/api/results/:id` | Admin/Teacher | Update marks |
| PATCH | `/api/results/:id/publish` | Admin | Publish single result |
| PATCH | `/api/results/publish-bulk` | Admin | Bulk publish by exam/year |
| DELETE | `/api/results/:id` | Admin | Delete result |

---

## 🔒 Security Features

1. **Password Hashing** — bcryptjs with salt rounds=12
2. **JWT Authentication** — Stateless tokens, expiry enforced
3. **Role-based Authorization** — Middleware enforces per-route access
4. **Rate Limiting** — 200 req/15min globally, 10 req/15min for auth
5. **Input Validation** — express-validator on all POST/PUT routes
6. **Helmet** — Sets 15+ secure HTTP headers (XSS, HSTS, etc.)
7. **CORS** — Restricts origins to configured CLIENT_URL
8. **Payload Size Limit** — `10kb` body limit prevents DoS
9. **Soft Deletes** — User data not permanently destroyed
10. **Password Change Detection** — Tokens issued before password change are rejected

---

## 🧪 Testing

### Manual Test Checklist

**Authentication**
- [ ] Login with correct credentials → success + JWT
- [ ] Login with wrong password → 401 with generic message
- [ ] Access protected route without token → 401
- [ ] Access admin route as student → 403
- [ ] Token expiry → automatic redirect to login

**Student Management**
- [ ] Create student with duplicate email → 409 Conflict
- [ ] Create student with duplicate roll number → 409 Conflict
- [ ] Create student with invalid academic year → 400
- [ ] Update student email to existing one → 409

**Result Entry**
- [ ] Enter marks exceeding maxMarks → 400 with field-specific error
- [ ] Enter negative marks → 400
- [ ] Enter duplicate result (same student/exam/year) → 409
- [ ] Teacher enters marks for unassigned subject → 403
- [ ] Student views unpublished result → 403

**Grade Calculation**
```
Input: 95/100 → Expected: A+ (95%), Passed
Input: 82/100 → Expected: A  (82%), Passed
Input: 34/100 → Expected: F  (34%), Failed
Input: 35/100 → Expected: D  (35%), Passed
Input: 0/100  → Expected: F  (0%),  Failed
```

**Edge Cases**
- [ ] Student with no results → dashboard shows empty state
- [ ] Bulk publish with no matching results → returns count=0
- [ ] Pagination: request page > totalPages → returns empty data array

---

## 🚀 Deployment

### Backend → Render
1. Push code to GitHub
2. New Web Service on Render → connect repo → set root to `backend/`
3. Build Command: `npm install`
4. Start Command: `node server.js`
5. Add all environment variables from `.env`

### Frontend → Vercel
1. Import frontend directory to Vercel
2. Framework: Vite
3. Add env variable: `VITE_API_URL=https://your-render-api.onrender.com/api`
4. Deploy

### MongoDB Atlas
1. Create free M0 cluster
2. Database Access: create user with read/write role
3. Network Access: allow `0.0.0.0/0` (or Render IP)
4. Copy connection string to `MONGO_URI`

---

## 📄 Resume Description (ATS Optimized)

> **Full Stack Developer | Student Result Management System**
>
> Designed and developed a production-ready Student Result Management System using React.js, Node.js, Express, and MongoDB. Implemented JWT-based authentication with role-based access control (RBAC) for Admin, Teacher, and Student roles. Built RESTful APIs with full CRUD operations, input validation (express-validator), and Mongoose ODM with compound indexing for data integrity. Features include automated grade calculation (A+/A/B+/B/C/D/F) based on percentage thresholds, server-side pagination and filtering for large datasets, interactive dashboards with Recharts visualizations, and PDF report generation using jsPDF. Secured the application with bcryptjs password hashing, Helmet security headers, rate limiting, and CORS. Deployed backend to Render and frontend to Vercel with MongoDB Atlas cloud database.
>
> **Key Technologies:** React.js · Tailwind CSS · Node.js · Express.js · MongoDB · Mongoose · JWT · bcrypt · Recharts · jsPDF · Vite · REST API

---

## 🎤 Viva / Interview Questions

### Architecture & Design
1. **Why did you separate the User and Student models?**
   - Separation of concerns: User handles authentication (email, password, role), Student handles academic profile (roll number, class, marks). This allows a student to change email without affecting their academic record and keeps the auth logic clean.

2. **How do you prevent duplicate results?**
   - A compound unique index `{ student, examType, academicYear }` at the database level ensures only one result per student per exam per year. The controller also checks beforehand and returns a 409 with a meaningful message.

3. **How does grade calculation work?**
   - A `pre('save')` hook in the Result model computes per-subject `percentage`, `grade`, and `isPassed` for every mark entry, then aggregates `totalMarksObtained`, `overallPercentage`, `overallGrade`, and `isPassed` (true only if ALL subjects are passed).

4. **What is RBAC and how did you implement it?**
   - Role-Based Access Control restricts API endpoints based on the user's role. The `authorize(...roles)` middleware factory checks `req.user.role` against the allowed roles for that route. Roles are Admin, Teacher, Student.

5. **Why use soft deletes instead of hard deletes?**
   - Soft deletes set `isActive: false` instead of removing the document. This preserves historical data (results, audit trails) and allows reactivation. Hard delete would orphan related Result documents.

### Security
6. **How is the JWT validated on every request?**
   - The `authenticate` middleware extracts the Bearer token, calls `jwt.verify()`, then fetches a fresh user from the DB to detect deactivated accounts or password changes since token issuance.

7. **What is the purpose of `passwordChangedAt` on the User model?**
   - If a user changes their password, `passwordChangedAt` is set. On each request, the token's `iat` (issued-at) is compared against this timestamp. If the token was issued before the change, it is rejected — forcing re-login.

8. **How do you prevent XSS?**
   - Helmet sets `Content-Security-Policy`, `X-XSS-Protection`, and other headers. Input is validated/trimmed server-side. React escapes JSX output by default.

9. **What does `select: false` on the password field do?**
   - It excludes the `password` field from all `.find()` queries by default. You must explicitly use `.select('+password')` to include it — e.g., during login.

### Performance
10. **What indexes are used and why?**
    - `User`: `{ email: 1 }` for O(log n) login lookup; `{ role: 1 }` for filtering by role.
    - `Student`: `{ rollNumber: 1 }`, `{ class: 1, section: 1 }`.
    - `Result`: compound unique `{ student, examType, academicYear }` plus `{ class, section, examType }` for class-level queries.

11. **How does pagination work?**
    - The client sends `page` and `limit` query params. The backend calculates `skip = (page-1) * limit` and uses `.skip().limit()` in Mongoose. `countDocuments()` runs in parallel with the data query using `Promise.all` for efficiency.
