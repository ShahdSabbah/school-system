import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // استرجاع التوكن وبيانات المستخدم من localStorage عند فتح التطبيق
  const [token, setToken] = useState(() => localStorage.getItem('sms_auth_token') || null);
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('sms_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  // عدم حجب الواجهة عند وجود بيانات مستخدم محفوظة مسبقاً لتسريع التحميل
  const [loading, setLoading] = useState(
    () => Boolean(localStorage.getItem('sms_auth_token')) && !localStorage.getItem('sms_user')
  );

  // التحقق من صلاحية التوكن وتحديث بيانات المستخدم من السيرفر
  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    api
      .get('/auth/me')
      .then((res) => {
        if (!cancelled) {
          setUser(res.data.user);
          localStorage.setItem('sms_user', JSON.stringify(res.data.user));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setToken(null);
          setUser(null);
          localStorage.removeItem('sms_auth_token');
          localStorage.removeItem('sms_user');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  // الاستماع لحدث انتهاء التوكن الصادر من معترض Axios
  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('sms:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('sms:unauthorized', handleUnauthorized);
  }, []);

  // حفظ التوكن وبيانات المستخدم بعد تسجيل الدخول الناجح
  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem('sms_auth_token', newToken);
    localStorage.setItem('sms_user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  // تسجيل الخروج من السيرفر وحذف البيانات المحلية
  const logout = async () => {
    try {
      if (token) {
        await api.post('/auth/logout');
      }
    } catch {
      // تجاهل أخطاء الشبكة عند إنهاء الجلسة المحلية
    } finally {
      localStorage.removeItem('sms_auth_token');
      localStorage.removeItem('sms_user');
      setToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ token, user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
