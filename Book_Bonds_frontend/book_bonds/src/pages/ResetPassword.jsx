import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import BrandLogo from '../components/BrandLogo';
import BrandPanel from '../components/BrandPanel';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post(`/auth/reset-password/${token}`, { newPassword });
      toast.success(res.data.message || 'Password reset successfully!');
      navigate('/login');
    } catch (err) {
      const msg = err.response?.data?.message || 'Reset link is invalid or expired.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-parchment lg:grid-cols-2">
      <BrandPanel
        heading="Choose a fresh password."
        subtitle="Pick something strong and memorable — then jump straight back into swapping and discovering books."
      />

      <main className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="mb-8 lg:hidden">
          <BrandLogo size="lg" />
        </div>

        <div className="bb-card w-full max-w-md p-7 sm:p-9">
          <h2 className="font-display text-3xl font-semibold text-espresso">
            Set new password
          </h2>
          <p className="mt-1.5 text-sm text-stone">
            Must be at least 6 characters long.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-terracotta/30 bg-terracotta-soft px-4 py-3 text-sm font-medium text-terracotta-dark">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-new-password" className="bb-label">
                New password
              </label>
              <input
                id="reset-new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="bb-input"
              />
            </div>

            <div>
              <label htmlFor="reset-confirm-password" className="bb-label">
                Confirm password
              </label>
              <input
                id="reset-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="bb-input"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="bb-btn-primary w-full py-3"
            >
              {submitting ? 'Updating...' : 'Reset password'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone">
            <Link
              to="/login"
              className="font-semibold text-pine underline-offset-4 transition hover:text-terracotta hover:underline"
            >
              Back to sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
