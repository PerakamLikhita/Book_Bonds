import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import BrandLogo from '../components/BrandLogo';
import BrandPanel from '../components/BrandPanel';

export default function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    const emailRegex = /^[a-zA-Z0-9._%+-]+@rguktong\.ac\.in$/i;
    if (!emailRegex.test(email.trim())) {
      setError('Only @rguktong.ac.in email addresses are allowed.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: email.trim() });
      setResult(res.data);
      toast.success('Check below for your password reset instructions.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not process request.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-parchment lg:grid-cols-2">
      <BrandPanel
        heading="Forgot your password? No problem."
        subtitle="Enter the email you registered with and we'll generate a secure, time-limited link to get you back to your bookshelf."
      />

      <main className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="mb-8 lg:hidden">
          <BrandLogo size="lg" />
        </div>

        <div className="bb-card w-full max-w-md p-7 sm:p-9">
          <h2 className="font-display text-3xl font-semibold text-espresso">
            Reset password
          </h2>
          <p className="mt-1.5 text-sm text-stone">
            Enter your account email to receive a reset link.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-terracotta/30 bg-terracotta-soft px-4 py-3 text-sm font-medium text-terracotta-dark">
              {error}
            </div>
          )}

          {result && (
            <div className="mt-5 space-y-2 rounded-xl border border-pine/25 bg-pine-soft px-4 py-3.5 text-sm text-pine">
              <p className="font-medium">{result.message}</p>
              {result.devToken && (
                <div className="border-t border-pine/15 pt-2 text-xs">
                  <p className="text-stone">Local development reset link:</p>
                  <Link
                    to={`/reset-password/${result.devToken}`}
                    className="mt-1 inline-block font-semibold text-pine underline hover:text-terracotta"
                  >
                    Open password reset page →
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="forgot-email" className="bb-label">
                College email
              </label>
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder="yourid@rguktong.ac.in"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                className="bb-input"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="bb-btn-primary w-full py-3"
            >
              {submitting ? 'Sending...' : 'Send reset link'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone">
            Remembered it?{' '}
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
