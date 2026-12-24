import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// حماية المسارات حسب تسجيل الدخول والدور المسموح به
export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-burgundy border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-espresso-muted">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  // توجيه الزائر غير المسجل إلى صفحة الدخول
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // إعادة توجيه المستخدم إلى لوحته الخاصة إذا حاول فتح لوحة دور آخر
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const redirectMap = {
      admin: '/admin',
      teacher: '/teacher',
      student: '/student',
    };
    return <Navigate to={redirectMap[user.role] || '/login'} replace />;
  }

  return children;
}
