# ExpenseFlow — Expense Management System

## Architecture

```
expense-management/
├── backend/       Spring Boot 3 + Java 21 + PostgreSQL + JWT + WebSocket + AWS Textract
├── web/           React + Vite (port 5175) + Tailwind CSS
└── mobile/        React Native (Android)
```

## Prerequisites

- Java 21+
- Maven 3.9+
- Node.js 20+
- PostgreSQL 15+
- AWS account (Textract + S3) — optional: works without for manual entry
- Android Studio (for mobile)

---

## 1. Database Setup

```sql
CREATE DATABASE expense_db;
```

PostgreSQL runs on localhost:5432 with user `postgres` / password `postgres`.
Change in `backend/src/main/resources/application.yml` if needed.

---

## 2. Backend (Spring Boot)

```bash
cd backend

# Set AWS credentials (or edit application.yml)
set AWS_ACCESS_KEY=your-key
set AWS_SECRET_KEY=your-secret

mvn spring-boot:run
```

Backend runs on **http://localhost:8082**

### Key API Endpoints

| Method | Path | Role | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | Public | Register user |
| POST | /api/auth/login | Public | Login → JWT |
| POST | /api/expenses | Employee | Create expense |
| POST | /api/expenses/upload | Employee | Upload invoice (OCR) |
| GET  | /api/expenses/my | Employee | My expenses |
| GET  | /api/expenses/my/stats | Employee | My stats + balance |
| GET  | /api/advances/my | Employee | My advance history |
| GET  | /api/admin/expenses | Admin | All expenses |
| PATCH | /api/admin/expenses/{id}/review | Admin | Approve/Reject |
| POST | /api/admin/advance | Admin | Add advance to employee |
| GET  | /api/admin/stats | Admin | Dashboard stats |
| GET  | /api/admin/employees | Admin | All employees |

### WebSocket Topics

| Destination | Who subscribes | Event |
|------------|----------------|-------|
| /topic/expenses/new | Admins | New expense submitted |
| /topic/expenses/updated | Admins | Expense reviewed |
| /user/queue/expense-update | Employee | Their expense approved/rejected |
| /user/queue/advance-update | Employee | Advance added to their account |

### Create first admin

Register via API with `role: "ADMIN"`:

```bash
curl -X POST http://localhost:8082/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","email":"admin@company.com","password":"admin123","role":"ADMIN"}'
```

---

## 3. Web UI

```bash
cd web
npm install
npm run dev
```

Web app runs on **http://localhost:5175**

Vite proxies `/api` and `/ws` to localhost:8080 automatically.

---

## 4. React Native (Android)

```bash
cd mobile
npm install

# Run on Android emulator or device
npx react-native run-android
```

### Important: Backend URL

- **Android Emulator**: uses `10.0.2.2` (already configured) → maps to localhost
- **Physical device**: edit `mobile/src/services/api.ts` and `mobile/src/services/websocket.ts`:
  - Change `10.0.2.2` to your machine's local IP (e.g. `192.168.1.100`)

### Android Permissions (add to AndroidManifest.xml)

```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.INTERNET" />
```

---

## Features

### Employee
- Register / Login
- Submit expenses manually (title, amount, category, date, description)
- Upload invoice via camera or gallery → AWS Textract auto-extracts vendor, amount, date
- View all personal expenses with status filters
- Real-time notifications when expense is approved/rejected
- View cash-in-hand balance and advance transaction history

### Admin
- View all employee expenses with filtering
- Approve or reject expenses with comment
- Add advance payments to any employee (real-time balance update)
- Analytics dashboard with charts (category breakdown, status distribution)
- Employee management with balance overview

---

## Environment Variables

```
AWS_ACCESS_KEY=your-aws-access-key
AWS_SECRET_KEY=your-aws-secret-key
```

Or edit `backend/src/main/resources/application.yml` directly.
