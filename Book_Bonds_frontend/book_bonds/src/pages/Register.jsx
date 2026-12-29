import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import BrandLogo from '../components/BrandLogo';
import BrandPanel from '../components/BrandPanel';

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  department: '',
  id: '',
  contact: '',
};

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const toast = useToast();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextValue = name === 'contact' ? value.replace(/\D/g, '').slice(0, 10) : value;
    setFormData((prev) => ({ ...prev, [name]: nextValue }));
    if (errors[name] || errors.form) {
      setErrors((prev) => ({ ...prev, [name]: '', form: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    const emailRegex = /^[a-zA-Z0-9._%+-]+@rguktong\.ac\.in$/i;
    const contactRegex = /^\d{10}$/;

    if (formData.name.trim().length < 2) {
      nextErrors.name = 'Name must be at least 2 characters.';
    }
    if (!emailRegex.test(formData.email.trim())) {
      nextErrors.email = 'Only @rguktong.ac.in email addresses are allowed.';
    }
    if (formData.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    if (!formData.department.trim()) {
      nextErrors.department = 'Department is required.';
    }
    if (!formData.id.trim()) {
      nextErrors.id = 'Member / Student ID is required.';
    }
    if (!contactRegex.test(formData.contact.trim())) {
      nextErrors.contact = 'Enter a 10-digit phone number.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const data = await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        department: formData.department.trim(),
        id: formData.id.trim(),
        contact: formData.contact.trim(),
      });
      toast.success(data.message || 'Account created!');
      navigate(data.token ? '/home' : '/login');
    } catch (err) {
      const apiErrors = err.response?.data?.errors || {};
      const message = err.response?.data?.message || 'Registration failed. Please try again.';
      setErrors({ ...apiErrors, form: message });
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const clearForm = () => {
    setFormData(INITIAL_FORM);
    setErrors({});
  };

  return (
    <div className="grid min-h-screen bg-parchment lg:grid-cols-2">
      <BrandPanel
        heading="Join a community that shares what it reads."
        subtitle="Create your BookBonds account with your @rguktong.ac.in college email to list books, discover great reads on campus, and connect with fellow students."
      />

      <main className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="mb-8 lg:hidden">
          <BrandLogo size="lg" />
        </div>

        <div className="bb-card w-full max-w-md p-7 sm:p-9">
          <div className="mb-6">
            <h2 className="font-display text-3xl font-semibold text-espresso">
              Create your account
            </h2>
            <p className="mt-1.5 text-sm text-stone">
              Use your <strong className="text-espresso">@rguktong.ac.in</strong> college email.
            </p>
          </div>

          {errors.form && (
            <div className="mb-5 rounded-xl border border-terracotta/30 bg-terracotta-soft px-4 py-3 text-sm font-medium text-terracotta-dark">
              {errors.form}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="name" className="bb-label">
                Full name <span className="text-terracotta">*</span>
              </label>
              <input
                type="text"
                id="name"
                name="name"
                placeholder="e.g. Ananya Rao"
                value={formData.name}
                onChange={handleChange}
                className={`bb-input ${errors.name ? 'bb-input-error' : ''}`}
              />
              {errors.name && (
                <p className="mt-1 text-xs font-medium text-terracotta-dark">{errors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="bb-label">
                College email <span className="text-terracotta">*</span>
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
              <label htmlFor="password" className="bb-label">
                Password <span className="text-terracotta">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="department" className="bb-label">
                  Department <span className="text-terracotta">*</span>
                </label>
                <input
                  type="text"
                  id="department"
                  name="department"
                  placeholder="e.g. CSE"
                  value={formData.department}
                  onChange={handleChange}
                  className={`bb-input ${errors.department ? 'bb-input-error' : ''}`}
                />
                {errors.department && (
                  <p className="mt-1 text-xs font-medium text-terracotta-dark">
                    {errors.department}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="id" className="bb-label">
                  Member / ID No <span className="text-terracotta">*</span>
                </label>
                <input
                  type="text"
                  id="id"
                  name="id"
                  placeholder="e.g. O200123"
                  value={formData.id}
                  onChange={handleChange}
                  className={`bb-input ${errors.id ? 'bb-input-error' : ''}`}
                />
                {errors.id && (
                  <p className="mt-1 text-xs font-medium text-terracotta-dark">{errors.id}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="contact" className="bb-label">
                Contact number <span className="text-terracotta">*</span>
              </label>
              <input
                type="tel"
                id="contact"
                name="contact"
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit mobile number"
                value={formData.contact}
                onChange={handleChange}
                className={`bb-input ${errors.contact ? 'bb-input-error' : ''}`}
              />
              {errors.contact && (
                <p className="mt-1 text-xs font-medium text-terracotta-dark">{errors.contact}</p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="bb-btn-primary flex-1 py-3"
              >
                {submitting ? 'Creating...' : 'Create account'}
              </button>
              <button
                type="button"
                onClick={clearForm}
                disabled={submitting}
                className="bb-btn-secondary py-3"
              >
                Clear
              </button>
            </div>
          </form>

          <p className="mt-6 text-center text-sm text-stone">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-pine underline-offset-4 transition hover:text-terracotta hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
