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
import AdminOverview from './pages/admin/AdminOverview';
import TeachersPage from './pages/admin/TeachersPage';
import StudentsPage from './pages/admin/StudentsPage';
import CoursesPage from './pages/admin/CoursesPage';
import EnrollmentsPage from './pages/admin/EnrollmentsPage';
import SchedulesPage from './pages/admin/SchedulesPage';
import AdminAttendancePage from './pages/admin/AdminAttendancePage';
import ReportsPage from './pages/admin/ReportsPage';
import NotificationsView from './pages/shared/NotificationsView';
import TeacherCoursesPage from './pages/teacher/TeacherCoursesPage';
import TeacherSchedulePage from './pages/teacher/TeacherSchedulePage';
import TeacherCourseStudentsPage from './pages/teacher/TeacherCourseStudentsPage';
import TeacherAttendancePage from './pages/teacher/TeacherAttendancePage';
import TeacherMaterialsPage from './pages/teacher/TeacherMaterialsPage';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentCoursesPage from './pages/student/StudentCoursesPage';
import StudentCourseWorkspace from './pages/student/StudentCourseWorkspace';
import StudentGradesPage from './pages/student/StudentGradesPage';
import StudentAttendancePage from './pages/student/StudentAttendancePage';
import StudentSchedulePage from './pages/student/StudentSchedulePage';
import StudentMaterialsPage from './pages/student/StudentMaterialsPage';
import StudentNotificationsPage from './pages/student/StudentNotificationsPage';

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

// عناصر القائمة الجانبية لبوابة الطالب (تفتح مباشرة على موادي بأسلوب Moodle)
const studentNavItems = [
  { to: '/student/courses', labelKey: 'myCourses', icon: BookOpen },
  { to: '/student/dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
  { to: '/student/grades', labelKey: 'myGrades', icon: Award },
  { to: '/student/attendance', labelKey: 'attendance', icon: CalendarCheck },
  { to: '/student/schedule', labelKey: 'schedule', icon: CalendarDays },
  { to: '/student/notifications', labelKey: 'notifications', icon: Bell },
];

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
        <Route index element={<Navigate to="courses" replace />} />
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
  );
}
