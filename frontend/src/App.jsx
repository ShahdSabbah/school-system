import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  FileBarChart2,
  GraduationCap,
  LayoutDashboard,
  Users,
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';

// تحميل صفحات البوابات عند الحاجة فقط لتقليل حجم الملف الأساسي وتسريع فتح الموقع
const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'));
const TeachersPage = lazy(() => import('./pages/admin/TeachersPage'));
const StudentsPage = lazy(() => import('./pages/admin/StudentsPage'));
const CoursesPage = lazy(() => import('./pages/admin/CoursesPage'));
const EnrollmentsPage = lazy(() => import('./pages/admin/EnrollmentsPage'));
const SchedulesPage = lazy(() => import('./pages/admin/SchedulesPage'));
const AdminAttendancePage = lazy(() => import('./pages/admin/AdminAttendancePage'));
const ReportsPage = lazy(() => import('./pages/admin/ReportsPage'));
const NotificationsView = lazy(() => import('./pages/shared/NotificationsView'));

const TeacherCoursesPage = lazy(() => import('./pages/teacher/TeacherCoursesPage'));
const TeacherSchedulePage = lazy(() => import('./pages/teacher/TeacherSchedulePage'));
const TeacherCourseStudentsPage = lazy(() => import('./pages/teacher/TeacherCourseStudentsPage'));
const TeacherAttendancePage = lazy(() => import('./pages/teacher/TeacherAttendancePage'));
const TeacherMaterialsPage = lazy(() => import('./pages/teacher/TeacherMaterialsPage'));

const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const StudentCoursesPage = lazy(() => import('./pages/student/StudentCoursesPage'));
const StudentCourseWorkspace = lazy(() => import('./pages/student/StudentCourseWorkspace'));
const StudentGradesPage = lazy(() => import('./pages/student/StudentGradesPage'));
const StudentAttendancePage = lazy(() => import('./pages/student/StudentAttendancePage'));
const StudentSchedulePage = lazy(() => import('./pages/student/StudentSchedulePage'));
const StudentMaterialsPage = lazy(() => import('./pages/student/StudentMaterialsPage'));
const StudentNotificationsPage = lazy(() => import('./pages/student/StudentNotificationsPage'));

// عناصر القائمة الجانبية لبوابة مدير النظام
const adminNavItems = [
  { to: '/admin', labelKey: 'overview', icon: LayoutDashboard, end: true },
  { to: '/admin/teachers', labelKey: 'teachers', icon: GraduationCap },
  { to: '/admin/students', labelKey: 'students', icon: Users },
  { to: '/admin/courses', labelKey: 'courses', icon: BookOpen },
  { to: '/admin/enrollments', labelKey: 'enrollments', icon: ClipboardList },
  { to: '/admin/schedules', labelKey: 'schedules', icon: CalendarDays },
  { to: '/admin/attendance', labelKey: 'attendance', icon: CalendarCheck },
  { to: '/admin/reports', labelKey: 'reports', icon: FileBarChart2 },
  { to: '/admin/notifications', labelKey: 'notifications', icon: Bell },
];

// عناصر القائمة الجانبية لبوابة المعلم
const teacherNavItems = [
  { to: '/teacher', labelKey: 'myCourses', icon: BookOpen, end: true },
  { to: '/teacher/schedule', labelKey: 'schedule', icon: CalendarDays },
  { to: '/teacher/notifications', labelKey: 'notifications', icon: Bell },
];

// عناصر القائمة الجانبية لبوابة الطالب (تفتح مباشرة على لوحة التحكم الترحيبية)
const studentNavItems = [
  { to: '/student/dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
  { to: '/student/courses', labelKey: 'myCourses', icon: BookOpen },
  { to: '/student/grades', labelKey: 'myGrades', icon: Award },
  { to: '/student/attendance', labelKey: 'attendance', icon: CalendarCheck },
  { to: '/student/schedule', labelKey: 'schedule', icon: CalendarDays },
  { to: '/student/notifications', labelKey: 'notifications', icon: Bell },
];

// مؤشر تحميل خفيف يظهر للحظة أثناء تنزيل ملف الصفحة عند فتحها أول مرة
function PageFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-3 border-cream-dark border-t-burgundy animate-spin" />
    </div>
  );
}

function RootRedirect() {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'teacher') return <Navigate to="/teacher" replace />;
  return <Navigate to="/student" replace />;
}

export default function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* مسارات لوحة تحكم مدير النظام */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <DashboardLayout title="Admin Dashboard" subtitleKey="adminPortal" navItems={adminNavItems} />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminOverview />} />
          <Route path="teachers" element={<TeachersPage />} />
          <Route path="students" element={<StudentsPage />} />
          <Route path="courses" element={<CoursesPage />} />
          <Route path="enrollments" element={<EnrollmentsPage />} />
          <Route path="schedules" element={<SchedulesPage />} />
          <Route path="attendance" element={<AdminAttendancePage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="notifications" element={<NotificationsView />} />
        </Route>

        {/* مسارات بوابة المعلم */}
        <Route
          path="/teacher"
          element={
            <ProtectedRoute allowedRoles={['teacher']}>
              <DashboardLayout title="Teacher Portal" subtitleKey="teacherPortal" navItems={teacherNavItems} />
            </ProtectedRoute>
          }
        >
          <Route index element={<TeacherCoursesPage />} />
          <Route path="schedule" element={<TeacherSchedulePage />} />
          <Route path="courses/:courseId/students" element={<TeacherCourseStudentsPage />} />
          <Route path="courses/:courseId/attendance" element={<TeacherAttendancePage />} />
          <Route path="courses/:courseId/materials" element={<TeacherMaterialsPage />} />
          <Route path="notifications" element={<NotificationsView />} />
        </Route>

        {/* مسارات بوابة الطالب */}
        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <DashboardLayout title="Student Portal" subtitleKey="studentPortal" navItems={studentNavItems} />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="courses" element={<StudentCoursesPage />} />
          <Route path="courses/:courseId" element={<StudentCourseWorkspace />} />
          <Route path="courses/:courseId/materials" element={<StudentMaterialsPage />} />
          <Route path="grades" element={<StudentGradesPage />} />
          <Route path="attendance" element={<StudentAttendancePage />} />
          <Route path="schedule" element={<StudentSchedulePage />} />
          <Route path="notifications" element={<StudentNotificationsPage />} />
        </Route>

        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </Suspense>
  );
}
