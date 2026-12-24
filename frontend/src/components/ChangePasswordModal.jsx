import { useState } from 'react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import Modal from './Modal';

// نافذة تغيير كلمة المرور للمستخدم الحالي
export default function ChangePasswordModal({ isOpen, onClose }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({
    current_password: '',
    new_password: '',
    new_password_confirmation: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      const res = await api.post('/auth/change-password', form);
      setSuccess(t('passwordUpdated') || res.data.message);
      setForm({ current_password: '', new_password: '', new_password_confirmation: '' });
      setTimeout(() => {
        setSuccess('');
        onClose();
      }, 1200);
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) {
        setError(Object.values(errors).flat().join(' '));
      } else {
        setError(err.response?.data?.message || 'Failed to update password.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('changePassword')} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
            {success}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-espresso mb-1">{t('currentPassword')}</label>
          <input
            type="password"
            required
            value={form.current_password}
            onChange={(e) => setForm({ ...form, current_password: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/40 focus:border-burgundy"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-espresso mb-1">{t('newPassword')}</label>
          <input
            type="password"
            required
            minLength={8}
            value={form.new_password}
            onChange={(e) => setForm({ ...form, new_password: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/40 focus:border-burgundy"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-espresso mb-1">{t('confirmNewPassword')}</label>
          <input
            type="password"
            required
            minLength={8}
            value={form.new_password_confirmation}
            onChange={(e) => setForm({ ...form, new_password_confirmation: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-lg border border-cream-dark focus:outline-none focus:ring-2 focus:ring-burgundy/40 focus:border-burgundy"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-cream-dark text-sm font-medium text-espresso-muted hover:bg-cream"
          >
            {t('cancel')}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-lg bg-burgundy text-white text-sm font-semibold hover:bg-burgundy-dark disabled:opacity-60 transition"
          >
            {submitting ? t('saving') : t('updatePassword')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
