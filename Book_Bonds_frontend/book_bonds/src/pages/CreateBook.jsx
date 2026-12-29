import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import BookForm from '../components/BookForm';

export default function CreateBook() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [cloudinaryEnabled, setCloudinaryEnabled] = useState(true);

  useEffect(() => {
    api
      .get('/books/meta')
      .then((res) => {
        if (typeof res.data?.cloudinaryEnabled === 'boolean') {
          setCloudinaryEnabled(res.data.cloudinaryEnabled);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      const res = await api.post('/books', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data.message || 'Book published!');
      navigate(`/books/${res.data.book._id}`);
      return null;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not publish listing.');
      return err.response?.data?.errors || null;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-parchment">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone transition hover:text-pine"
        >
          ← Back to Explore
        </Link>

        <div className="mt-4 bb-card p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="font-display text-3xl font-semibold text-espresso">
              Post a Book
            </h1>
            <p className="mt-1.5 text-sm text-stone">
              Share a textbook or favourite read to sell, swap, or pass along for free.
            </p>
          </div>

          <BookForm
            initialValues={{ department: user?.department || '' }}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/explore')}
            submitting={submitting}
            submitLabel="Publish listing"
            cloudinaryEnabled={cloudinaryEnabled}
          />
        </div>
      </main>
    </div>
  );
}
