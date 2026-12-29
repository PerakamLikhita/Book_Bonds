import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import BookCard from '../components/BookCard';

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'BB'
  );
}

export default function Profile() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('listings');
  const [myBooks, setMyBooks] = useState([]);
  const [savedBooks, setSavedBooks] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [ratingStats, setRatingStats] = useState({ ratingAvg: 0, ratingCount: 0 });
  const [loadingBooks, setLoadingBooks] = useState(true);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [loadingReviews, setLoadingReviews] = useState(true);

  const [profileForm, setProfileForm] = useState({
    name: '',
    department: '',
    contact: '',
    year: '',
    bio: '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        department: user.department || '',
        contact: user.contact || '',
        year: user.year || '',
        bio: user.bio || '',
      });
    }
  }, [user]);

  useEffect(() => {
    let active = true;

    api
      .get('/books/mine')
      .then((res) => {
        if (active) setMyBooks(res.data.books || []);
      })
      .catch(() => {
        if (active) setMyBooks([]);
      })
      .finally(() => {
        if (active) setLoadingBooks(false);
      });

    api
      .get('/user/wishlist')
      .then((res) => {
        if (active) setSavedBooks(res.data.books || []);
      })
      .catch(() => {
        if (active) setSavedBooks([]);
      })
      .finally(() => {
        if (active) setLoadingSaved(false);
      });

    if (user?._id) {
      api
        .get(`/reviews/user/${user._id}`)
        .then((res) => {
          if (!active) return;
          setReviews(res.data.reviews || []);
          setRatingStats({
            ratingAvg: res.data.ratingAvg || 0,
            ratingCount: res.data.ratingCount || 0,
          });
        })
        .catch(() => {})
        .finally(() => {
          if (active) setLoadingReviews(false);
        });
    } else {
      setLoadingReviews(false);
    }

    return () => {
      active = false;
    };
  }, [user?._id]);

  const handleSavedChange = (bookId, isSaved) => {
    if (!isSaved) {
      setSavedBooks((prev) => prev.filter((item) => item._id !== bookId));
    }
  };

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    const nextValue = name === 'contact' ? value.replace(/\D/g, '').slice(0, 10) : value;
    setProfileForm((prev) => ({ ...prev, [name]: nextValue }));
    if (profileErrors[name]) {
      setProfileErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (profileForm.name.trim().length < 2) {
      nextErrors.name = 'Name must be at least 2 characters.';
    }
    if (!profileForm.department.trim()) {
      nextErrors.department = 'Department is required.';
    }
    if (!/^\d{10}$/.test(profileForm.contact.trim())) {
      nextErrors.contact = 'Enter a 10-digit phone number.';
    }
    if (profileForm.bio.trim().length > 300) {
      nextErrors.bio = 'Bio must be 300 characters or fewer.';
    }

    setProfileErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSavingProfile(true);
    try {
      const res = await api.put('/user/me', {
        name: profileForm.name.trim(),
        department: profileForm.department.trim(),
        contact: profileForm.contact.trim(),
        year: profileForm.year.trim(),
        bio: profileForm.bio.trim(),
      });
      updateUser(res.data.user);
      toast.success(res.data.message || 'Profile updated.');
    } catch (err) {
      const apiErrors = err.response?.data?.errors || {};
      setProfileErrors(apiErrors);
      toast.error(err.response?.data?.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
    if (passwordErrors[name]) {
      setPasswordErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!passwordForm.currentPassword) {
      nextErrors.currentPassword = 'Enter your current password.';
    }
    if (passwordForm.newPassword.length < 6) {
      nextErrors.newPassword = 'New password must be at least 6 characters.';
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setPasswordErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSavingPassword(true);
    try {
      const res = await api.put('/user/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success(res.data.message || 'Password updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      })
    : 'Recently';

  const tabClass = (key) =>
    `rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
      activeTab === key
        ? 'bg-pine text-ivory shadow-sm'
        : 'text-stone hover:text-espresso'
    }`;

  return (
    <div className="min-h-screen bg-parchment">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-3xl font-semibold text-espresso">My Shelf</h1>
            <p className="mt-1 text-sm text-stone">
              Manage your listed books, saved wishlist, reader reviews, and account security.
            </p>
          </div>
          <Link to="/books/new" className="bb-btn-primary w-fit">
            + Post a Book
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Summary sidebar */}
          <aside className="bb-card flex h-fit flex-col items-center p-6 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-pine font-display text-2xl font-semibold text-ivory shadow-soft">
              {getInitials(user?.name)}
            </div>
            <h2 className="mt-4 font-display text-xl font-semibold text-espresso">
              {user?.name}
            </h2>
            <p className="mt-0.5 text-xs text-stone">{user?.email}</p>

            {ratingStats.ratingCount > 0 && (
              <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#FBF3E4] px-3 py-1 text-xs font-semibold text-[#8E5D1A]">
                ★ {ratingStats.ratingAvg.toFixed(1)}
                <span className="font-normal text-stone">
                  ({ratingStats.ratingCount} review{ratingStats.ratingCount === 1 ? '' : 's'})
                </span>
              </div>
            )}

            <div className="mt-5 w-full space-y-2.5 border-t border-sand pt-5 text-left text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-stone">Member ID</span>
                <span className="rounded-md bg-linen px-2 py-0.5 font-semibold text-espresso">
                  {user?.id}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium text-stone">Department</span>
                <span className="font-semibold text-espresso">{user?.department}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium text-stone">Listings</span>
                <span className="font-semibold text-pine">{myBooks.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium text-stone">Saved</span>
                <span className="font-semibold text-terracotta">{savedBooks.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium text-stone">Joined</span>
                <span className="font-semibold text-espresso">{joinedDate}</span>
              </div>
            </div>
          </aside>

          {/* Main tabbed content */}
          <div className="lg:col-span-3">
            <div className="mb-5 inline-flex flex-wrap gap-1 rounded-xl border border-sand bg-ivory p-1">
              <button
                type="button"
                onClick={() => setActiveTab('listings')}
                className={tabClass('listings')}
              >
                My Listings ({myBooks.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('saved')}
                className={tabClass('saved')}
              >
                Saved ({savedBooks.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('reviews')}
                className={tabClass('reviews')}
              >
                Reviews ({ratingStats.ratingCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={tabClass('settings')}
              >
                Settings
              </button>
            </div>

            {activeTab === 'listings' &&
              (loadingBooks ? (
                <div className="bb-card p-10 text-center text-sm text-stone">
                  Loading your listings...
                </div>
              ) : myBooks.length === 0 ? (
                <div className="bb-card flex flex-col items-center justify-center px-6 py-16 text-center">
                  <p className="font-display text-2xl font-semibold text-espresso">
                    Your shelf is empty
                  </p>
                  <p className="mt-1.5 max-w-md text-sm text-stone">
                    List your first book so others can buy, swap, or claim it.
                  </p>
                  <Link to="/books/new" className="bb-btn-primary mt-5">
                    + Post your first book
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {myBooks.map((book) => (
                    <BookCard key={book._id} book={book} showStatus />
                  ))}
                </div>
              ))}

            {activeTab === 'saved' &&
              (loadingSaved ? (
                <div className="bb-card p-10 text-center text-sm text-stone">
                  Loading saved books...
                </div>
              ) : savedBooks.length === 0 ? (
                <div className="bb-card flex flex-col items-center justify-center px-6 py-16 text-center">
                  <p className="font-display text-2xl font-semibold text-espresso">
                    No saved books yet
                  </p>
                  <p className="mt-1.5 max-w-md text-sm text-stone">
                    Bookmark books while exploring to keep track of titles you want later.
                  </p>
                  <Link to="/explore" className="bb-btn-primary mt-5">
                    Explore books
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {savedBooks.map((book) => (
                    <BookCard
                      key={book._id}
                      book={book}
                      onWishlistChange={handleSavedChange}
                    />
                  ))}
                </div>
              ))}

            {activeTab === 'reviews' &&
              (loadingReviews ? (
                <div className="bb-card p-10 text-center text-sm text-stone">
                  Loading reviews...
                </div>
              ) : reviews.length === 0 ? (
                <div className="bb-card flex flex-col items-center justify-center px-6 py-16 text-center">
                  <p className="font-display text-2xl font-semibold text-espresso">
                    No reviews yet
                  </p>
                  <p className="mt-1.5 max-w-md text-sm text-stone">
                    Complete a book sale, swap, or donation to earn ratings from fellow readers.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <article key={rev._id} className="bb-card p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-espresso">
                            {rev.reviewer?.name || 'Reader'}
                            {rev.reviewer?.department && (
                              <span className="ml-1.5 text-xs font-normal text-stone">
                                · {rev.reviewer.department}
                              </span>
                            )}
                          </p>
                          {rev.request?.book?.title && (
                            <p className="text-xs text-stone">
                              For <span className="text-pine">{rev.request.book.title}</span>
                            </p>
                          )}
                        </div>
                        <span className="rounded-full bg-[#FBF3E4] px-2.5 py-0.5 text-xs font-semibold text-[#8E5D1A]">
                          {'★'.repeat(rev.rating)}
                          {'☆'.repeat(5 - rev.rating)}
                        </span>
                      </div>
                      {rev.comment && (
                        <p className="mt-3 text-sm leading-relaxed text-espresso/90">
                          {rev.comment}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              ))}

            {activeTab === 'settings' && (
              <div className="space-y-6">
                {/* Edit profile details */}
                <section className="bb-card p-6 sm:p-7">
                  <h2 className="font-display text-xl font-semibold text-espresso">
                    Personal details
                  </h2>
                  <p className="mt-1 text-xs text-stone">
                    Email and Member ID are fixed to keep exchanges trustworthy.
                  </p>

                  <form onSubmit={handleProfileSubmit} noValidate className="mt-5 space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="profile-name" className="bb-label">
                          Full name
                        </label>
                        <input
                          id="profile-name"
                          name="name"
                          type="text"
                          value={profileForm.name}
                          onChange={handleProfileChange}
                          className={`bb-input ${profileErrors.name ? 'bb-input-error' : ''}`}
                        />
                        {profileErrors.name && (
                          <p className="mt-1 text-xs font-medium text-terracotta-dark">
                            {profileErrors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="profile-contact" className="bb-label">
                          Contact number
                        </label>
                        <input
                          id="profile-contact"
                          name="contact"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={profileForm.contact}
                          onChange={handleProfileChange}
                          className={`bb-input ${profileErrors.contact ? 'bb-input-error' : ''}`}
                        />
                        {profileErrors.contact && (
                          <p className="mt-1 text-xs font-medium text-terracotta-dark">
                            {profileErrors.contact}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="profile-department" className="bb-label">
                          Department
                        </label>
                        <input
                          id="profile-department"
                          name="department"
                          type="text"
                          value={profileForm.department}
                          onChange={handleProfileChange}
                          className={`bb-input ${
                            profileErrors.department ? 'bb-input-error' : ''
                          }`}
                        />
                        {profileErrors.department && (
                          <p className="mt-1 text-xs font-medium text-terracotta-dark">
                            {profileErrors.department}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="profile-year" className="bb-label">
                          Year / Role (optional)
                        </label>
                        <input
                          id="profile-year"
                          name="year"
                          type="text"
                          placeholder="e.g. 3rd Year, Alumni, Reader"
                          value={profileForm.year}
                          onChange={handleProfileChange}
                          className="bb-input"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <label htmlFor="profile-bio" className="bb-label">
                          Short bio (optional)
                        </label>
                        <span className="text-[11px] text-stone">
                          {profileForm.bio.length}/300
                        </span>
                      </div>
                      <textarea
                        id="profile-bio"
                        name="bio"
                        rows={3}
                        maxLength={300}
                        placeholder="Share your favourite genres or subjects you're looking for..."
                        value={profileForm.bio}
                        onChange={handleProfileChange}
                        className={`bb-input resize-none ${
                          profileErrors.bio ? 'bb-input-error' : ''
                        }`}
                      />
                      {profileErrors.bio && (
                        <p className="mt-1 text-xs font-medium text-terracotta-dark">
                          {profileErrors.bio}
                        </p>
                      )}
                    </div>

                    <div className="flex justify-end pt-1">
                      <button type="submit" disabled={savingProfile} className="bb-btn-primary">
                        {savingProfile ? 'Saving...' : 'Save changes'}
                      </button>
                    </div>
                  </form>
                </section>

                {/* Change password */}
                <section className="bb-card p-6 sm:p-7">
                  <h2 className="font-display text-xl font-semibold text-espresso">
                    Change password
                  </h2>
                  <p className="mt-1 text-xs text-stone">
                    Choose a strong password of at least 6 characters.
                  </p>

                  <form onSubmit={handlePasswordSubmit} noValidate className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="currentPassword" className="bb-label">
                        Current password
                      </label>
                      <input
                        id="currentPassword"
                        name="currentPassword"
                        type="password"
                        autoComplete="current-password"
                        value={passwordForm.currentPassword}
                        onChange={handlePasswordChange}
                        className={`bb-input ${
                          passwordErrors.currentPassword ? 'bb-input-error' : ''
                        }`}
                      />
                      {passwordErrors.currentPassword && (
                        <p className="mt-1 text-xs font-medium text-terracotta-dark">
                          {passwordErrors.currentPassword}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="newPassword" className="bb-label">
                          New password
                        </label>
                        <input
                          id="newPassword"
                          name="newPassword"
                          type="password"
                          autoComplete="new-password"
                          value={passwordForm.newPassword}
                          onChange={handlePasswordChange}
                          className={`bb-input ${
                            passwordErrors.newPassword ? 'bb-input-error' : ''
                          }`}
                        />
                        {passwordErrors.newPassword && (
                          <p className="mt-1 text-xs font-medium text-terracotta-dark">
                            {passwordErrors.newPassword}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="confirmPassword" className="bb-label">
                          Confirm new password
                        </label>
                        <input
                          id="confirmPassword"
                          name="confirmPassword"
                          type="password"
                          autoComplete="new-password"
                          value={passwordForm.confirmPassword}
                          onChange={handlePasswordChange}
                          className={`bb-input ${
                            passwordErrors.confirmPassword ? 'bb-input-error' : ''
                          }`}
                        />
                        {passwordErrors.confirmPassword && (
                          <p className="mt-1 text-xs font-medium text-terracotta-dark">
                            {passwordErrors.confirmPassword}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button type="submit" disabled={savingPassword} className="bb-btn-secondary">
                        {savingPassword ? 'Updating...' : 'Update password'}
                      </button>
                    </div>
                  </form>
                </section>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
