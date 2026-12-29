import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import BookForm from '../components/BookForm';

export default function EditBook() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cloudinaryEnabled, setCloudinaryEnabled] = useState(true);

  useEffect(() => {
    let active = true;

    Promise.all([api.get(`/books/${id}`), api.get('/books/meta').catch(() => null)])
      .then(([bookRes, metaRes]) => {
        if (!active) return;
        const fetched = bookRes.data.book;
        if (user?._id && fetched.owner?._id && fetched.owner._id !== user._id) {
          toast.error('You can only edit your own listings.');
          navigate(`/books/${id}`, { replace: true });
          return;
        }
        setBook(fetched);
        if (typeof metaRes?.data?.cloudinaryEnabled === 'boolean') {
          setCloudinaryEnabled(metaRes.data.cloudinaryEnabled);
        }
      })
      .catch(() => {
        if (active) {
          toast.error('Book listing not found.');
          navigate('/explore', { replace: true });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, user, navigate, toast]);

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      const res = await api.put(`/books/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data.message || 'Listing updated.');
      navigate(`/books/${id}`);
      return null;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update listing.');
      return err.response?.data?.errors || null;
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !book) {
    return (
      <div className="min-h-screen bg-parchment">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-stone">
          Loading listing...
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-parchment">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <Link
          to={`/books/${id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone transition hover:text-pine"
        >
          ← Back to listing
        </Link>

        <div className="mt-4 bb-card p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="font-display text-3xl font-semibold text-espresso">Edit Listing</h1>
            <p className="mt-1.5 text-sm text-stone">
              Update book details, pricing, or cover photos.
            </p>
          </div>

          <BookForm
            initialValues={{
              title: book.title || '',
              author: book.author || '',
              isbn: book.isbn || '',
              subject: book.subject || '',
              department: book.department || '',
              semester: book.semester || '',
              category: book.category || 'textbook',
              condition: book.condition || 'good',
              listingType: book.listingType || 'sell',
              price: book.listingType === 'sell' ? String(book.price || '') : '',
              exchangePreference: book.exchangePreference || '',
              description: book.description || '',
            }}
            existingImages={book.images}
            onSubmit={handleSubmit}
            onCancel={() => navigate(`/books/${id}`)}
            submitting={submitting}
            submitLabel="Save changes"
            cloudinaryEnabled={cloudinaryEnabled}
          />
        </div>
      </main>
    </div>
  );
}
