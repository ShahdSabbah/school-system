import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ConfirmProvider } from './context/ConfirmContext';
import { LanguageProvider } from './context/LanguageContext';
import { ToastProvider } from './context/ToastContext';
import './index.css';
import App from './App.jsx';

// تشغيل التطبيق بدون StrictMode لتفادي تكرار طلبات الـ API أثناء التطوير
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <LanguageProvider>
      <ToastProvider>
        <ConfirmProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ConfirmProvider>
      </ToastProvider>
    </LanguageProvider>
  </BrowserRouter>
);
