import axios from 'axios';

// إنشاء عميل Axios مركزي مرتبط بباك إند Laravel
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  headers: {
    Accept: 'application/json',
  },
  timeout: 15000,
});

// إرفاق توكن Sanctum تلقائياً مع كل طلب صادر إن وجد
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('sms_auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// تنظيف الجلسة تلقائياً عند انتهاء صلاحية التوكن (401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const isLoginRequest = error.config?.url?.includes('/auth/login');
      if (!isLoginRequest) {
        localStorage.removeItem('sms_auth_token');
        localStorage.removeItem('sms_user');
        window.dispatchEvent(new Event('sms:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
