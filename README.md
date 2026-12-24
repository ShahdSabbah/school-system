# School Management System (SMS)

A full-stack School Management System built as a decoupled RESTful API and Single Page Application (SPA). The platform connects administrators, teachers, and students in one unified portal for course management, enrollments, schedules, grades, attendance tracking, learning materials, reports, and notifications.

## Tech Stack

- **Backend:** Laravel 13, PHP 8.3, Laravel Sanctum, MySQL
- **Frontend:** React 19, Vite 8, Tailwind CSS v4, Axios, React Router 7, Recharts, Lucide React
- **Testing:** PHPUnit 12 (Feature tests covering authentication, RBAC, CRUD, grades, materials, reports, notifications, public overview, and attendance)

## Key Features

- **Public Landing Page:** Live platform statistics and course showcase fetched from a public API endpoint.
- **Role-Based Authentication:** Secure login using email or username with Laravel Sanctum Bearer tokens, password change support, and strict role middleware (`admin`, `teacher`, `student`).
- **Admin Portal:**
  - Overview dashboard with summary cards and Recharts analytics (grade distribution, pass/fail rates, course enrollment breakdown).
  - Full management for Teachers, Students, Courses, Teacher Assignments, Enrollments, and Class Schedules.
  - Attendance monitoring report and Grades report with filtering and CSV export (UTF-8 BOM compatible with Excel).
  - Targeted announcements and notifications.
- **Teacher Portal:**
  - View assigned courses only (ownership-verified on every endpoint).
  - Record and update student grades (`midterm`, `practical`, `final`) with automatic total calculation and validation.
  - Mark daily attendance (`present`, `absent`, `late`) in bulk inside a database transaction.
  - Upload and manage course materials (PDF, DOC, DOCX, PPT, PPTX, ZIP).
- **Student Portal:**
  - Course-first workspace with tabs for Overview, Materials, Grades, and Attendance.
  - Dedicated dashboard, weekly schedule, printable grade transcript, attendance summary, and notifications.
- **Bilingual Interface:** Full Arabic (RTL) and English (LTR) support with instant switching.

## Project Structure

```text
school-system/
├── backend/    # Laravel 13 RESTful API
└── frontend/   # React 19 + Vite + Tailwind CSS v4 SPA
```

## Getting Started

### Prerequisites

- PHP 8.3+ (with `pdo_mysql`, `pdo_sqlite`, `mbstring`, `openssl`, `curl`, `zip`, `fileinfo`)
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

Create a MySQL database named `school_management_db`, then update your database settings in `backend/.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=school_management_db
DB_USERNAME=root
DB_PASSWORD=
```

Run migrations, seed sample data, link storage, and start the API server:

```bash
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

The API will be available at `http://127.0.0.1:8000/api`.

### 2. Frontend Setup

In a new terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The application will be available at `http://localhost:5173`.

## Running Tests

From the `backend` directory:

```bash
php vendor/bin/phpunit --testdox
```

## Seeded Demo Accounts

All seeded accounts use the password: `password123`

| Role    | Username   | Email                      |
| ------- | ---------- | -------------------------- |
| Admin   | `admin`    | `admin@school.edu`         |
| Teacher | `teacher1` | `ahmad.hassan@school.edu`  |
| Teacher | `teacher2` | `sara.ali@school.edu`      |
| Student | `student1` | `omar.khalid@school.edu`   |

## License

This project was developed for academic purposes.
