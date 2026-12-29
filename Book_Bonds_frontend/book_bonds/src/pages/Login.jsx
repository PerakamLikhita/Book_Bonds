import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import BrandLogo from '../components/BrandLogo';
import BrandPanel from '../components/BrandPanel';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const toast = useToast();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name] || errors.form) {
      setErrors((prev) => ({ ...prev, [name]: '', form: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    const emailRegex = /^[a-zA-Z0-9._%+-]+@rguktong\.ac\.in$/i;

    if (!emailRegex.test(formData.email.trim())) {
      nextErrors.email = 'Use your @rguktong.ac.in email address.';
    }
    if (!formData.password) {
      nextErrors.password = 'Enter your password.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const data = await login({
        email: formData.email.trim(),
        password: formData.password,
      });
      toast.success(data.message || 'Welcome back!');
      navigate('/home');
    } catch (err) {
      const message = err.response?.data?.message || 'Unable to sign in. Please try again.';
      setErrors({ form: message });
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-parchment lg:grid-cols-2">
      <BrandPanel
        heading="Give every finished book a second chapter."
        subtitle="Buy, sell, and swap textbooks or favourite reads directly with people in your community — simple, personal, and built for real conversations."
      />

      <main className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="mb-8 lg:hidden">
          <BrandLogo size="lg" />
        </div>

        <div className="bb-card w-full max-w-md p-7 sm:p-9">
          <div className="mb-7">
            <h2 className="font-display text-3xl font-semibold text-espresso">
              Welcome back
            </h2>
            <p className="mt-1.5 text-sm text-stone">
              Sign in to continue to your BookBonds shelf.
            </p>
          </div>

          {errors.form && (
            <div className="mb-5 rounded-xl border border-terracotta/30 bg-terracotta-soft px-4 py-3 text-sm font-medium text-terracotta-dark">
              {errors.form}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="email" className="bb-label">
                College email
              </label>
              <input
                type="email"
                id="email"
                name="email"
                autoComplete="email"
                placeholder="yourid@rguktong.ac.in"
                value={formData.email}
                onChange={handleChange}
                className={`bb-input ${errors.email ? 'bb-input-error' : ''}`}
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-terracotta-dark">{errors.email}</p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="bb-label mb-0">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-pine transition hover:text-terracotta hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`bb-input pr-16 ${errors.password ? 'bb-input-error' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-stone transition hover:text-pine"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs font-medium text-terracotta-dark">{errors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="bb-btn-primary mt-2 w-full py-3"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone">
            New to BookBonds?{' '}
            <Link
              to="/register"
              className="font-semibold text-pine underline-offset-4 transition hover:text-terracotta hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
