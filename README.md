# School Management System (SMS)

A full-stack School Management System built as a decoupled RESTful API and Single Page Application (SPA). It connects administrators, teachers, and students in one platform for managing courses, bulk enrollments, conflict-free schedules, grades, attendance, course materials, reports, and notifications.

## Tech Stack

- **Backend:** Laravel 13, PHP 8.3, Laravel Sanctum, MySQL
- **Frontend:** React 19, Vite 8, Tailwind CSS v4, Axios, React Router 7, Recharts, Lucide React
- **Testing & API Docs:** PHPUnit 12 (29 tests, 171 assertions) and Postman Collection v2.1 (52 requests)

## Main Features

- **Public Landing Page:** Live counts and active courses loaded from a public endpoint (`GET /api/public/overview`).
- **Authentication & Access Control:** Login via email or username using Laravel Sanctum Bearer tokens, password change, and role middleware (`admin`, `teacher`, `student`) with active-account checks.
- **Admin Portal:**
  - Overview dashboard with summary stats and Recharts analytics (grade distribution, pass/fail rates, course enrollment breakdown).
  - Full CRUD for teachers, students, and courses with debounced live search and pagination.
  - Safe course deletion: courses with enrolled students are automatically marked `disabled` instead of being deleted, and notifications are sent to the assigned teacher and enrolled students.
  - Bulk enrollment (`course_ids`) with a searchable student selector, automatic duplicate skipping, and `Semester 1` / `Semester 2` academic year dropdowns.
  - Schedule conflict detection for courses, teachers, rooms, and enrolled students (on both single and bulk enrollment).
  - Attendance monitoring grouped by course (collapsible accordion) with course, date, and status filters.
  - Grades reports with filtering, print header, and CSV export (UTF-8 BOM for Excel).
- **Teacher Portal:**
  - View assigned courses only (ownership checked on every request).
  - Weekly teaching schedule page (`/teacher/schedule`) grouped by day with print support and direct links to grades and attendance.
  - Grade entry and updates (`midterm`, `practical`, `final`) with automatic total calculation and validation.
  - Daily bulk attendance tracking inside a database transaction (`present`, `absent`, `late`).
  - Upload and delete course materials (PDF, DOC, DOCX, PPT, PPTX, ZIP) stored on disk with paths tracked in MySQL.
- **Student Portal:**
  - Opens on a welcome dashboard showing stats, enrolled courses, and recent announcements.
  - Course workspace with tabs for Overview, Materials, Grades, and Attendance.
  - Printable weekly schedule and printable grades transcript with dynamic academic year and semester filters (`Semester 1` / `Semester 2`).
  - Disabled courses remain visible to previously enrolled students with a clear status badge.
- **UI & Performance:**
  - Full Arabic (RTL) and English (LTR) support with reload-safe direction handling in `index.html`.
  - Custom toast notifications, confirmation dialogs, and a header notification bell dropdown synced with the sidebar badge.
  - Route-level code splitting with `React.lazy()` and `<Suspense>` to keep the initial JS bundle small (`Recharts` loads only on the admin overview).
  - Smart notification polling (every 60s, paused while the tab is hidden).

## Project Structure

```text
school-system/
├── backend/                             # Laravel 13 RESTful API
├── frontend/                            # React 19 + Vite + Tailwind CSS v4 SPA
└── school-system.postman_collection.json # Ready-to-import Postman collection (11 folders, 52 requests)
```

## Getting Started

### Prerequisites

- PHP 8.3+ (`pdo_mysql`, `pdo_sqlite`, `mbstring`, `openssl`, `curl`, `zip`, `fileinfo`)
- Composer
- Node.js 18+ and npm
- MySQL (e.g., via XAMPP)

### 1. Backend Setup

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Create a MySQL database named `school_management_db`, then set your connection values in `backend/.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=school_management_db
DB_USERNAME=root
DB_PASSWORD=
```

Run migrations, seed sample data, link storage, and start the server:

```bash
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

API base URL: `http://127.0.0.1:8000/api`

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

App URL: `http://localhost:5173`

## Testing & Postman

Run the automated backend tests from `backend/`:

```bash
php vendor/bin/phpunit --testdox
```

To test endpoints manually in Postman:
1. Open Postman and click **Import** -> **files**.
2. Select `school-system.postman_collection.json` from the project root.
3. Run any login request under **Auth** (`Admin`, `Teacher`, or `Student`). The token is saved automatically to `{{token}}` for all protected requests.

## Seeded Demo Data & Accounts

The seeder creates 6 teachers, 25 students, 8 active courses, 16 conflict-free weekly schedule slots, 93 enrollments (`Semester 1 - 2025/2026`), 90 grades, 465 attendance records, and 5 notifications.

Password for all seeded accounts: `password123`

| Role | Username | Email |
| --- | --- | --- |
| Admin | `admin` | `admin@school.edu` |
| Teachers | `teacher1` .. `teacher6` | e.g. `ahmad.hassan@school.edu`, `sara.ali@school.edu` |
| Students | `student1` .. `student25` | e.g. `omar.khalid@school.edu` |

## Author

Backend architecture and RESTful API developed by Shahd Sabbah.
