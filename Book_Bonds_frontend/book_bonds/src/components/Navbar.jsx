import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import BrandLogo from './BrandLogo';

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

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pendingRequests, unreadMessages } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.info('You have been signed out.');
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-pine-soft text-pine'
        : 'text-stone hover:bg-linen hover:text-espresso'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-sand/90 bg-ivory/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/home" className="shrink-0">
          <BrandLogo />
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 lg:flex">
          <NavLink to="/home" className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/explore" className={navLinkClass}>
            Explore
          </NavLink>
          <NavLink to="/requests" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              Requests
              {pendingRequests > 0 && (
                <span className="rounded-full bg-terracotta px-1.5 py-0.5 text-[10px] font-bold leading-none text-ivory">
                  {pendingRequests}
                </span>
              )}
            </span>
          </NavLink>
          <NavLink to="/chat" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              Messages
              {unreadMessages > 0 && (
                <span className="rounded-full bg-pine px-1.5 py-0.5 text-[10px] font-bold leading-none text-ivory">
                  {unreadMessages}
                </span>
              )}
            </span>
          </NavLink>
          <NavLink to="/profile" className={navLinkClass}>
            My Shelf
          </NavLink>
        </nav>

        {/* Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <Link to="/books/new" className="bb-btn-primary px-4 py-2 text-xs">
            + Post Book
          </Link>

          <Link
            to="/profile"
            className="flex items-center gap-2 rounded-full border border-sand bg-parchment/70 py-1 pl-1 pr-3 text-sm font-medium text-espresso transition hover:border-pine/40"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-pine text-xs font-semibold text-ivory">
              {getInitials(user?.name)}
            </span>
            <span className="max-w-[100px] truncate">{user?.name}</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-sand px-3 py-1.5 text-sm font-medium text-stone transition hover:border-terracotta/50 hover:bg-terracotta-soft hover:text-terracotta-dark"
          >
            Sign out
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-sand text-espresso transition hover:bg-linen lg:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="h-5 w-5"
          >
            {menuOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="border-t border-sand bg-ivory px-4 pb-4 pt-3 lg:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/home" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/explore" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              Explore Books
            </NavLink>
            <NavLink to="/requests" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              <span className="inline-flex items-center gap-1.5">
                Requests
                {pendingRequests > 0 && (
                  <span className="rounded-full bg-terracotta px-1.5 py-0.5 text-[10px] font-bold leading-none text-ivory">
                    {pendingRequests}
                  </span>
                )}
              </span>
            </NavLink>
            <NavLink to="/chat" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              <span className="inline-flex items-center gap-1.5">
                Messages
                {unreadMessages > 0 && (
                  <span className="rounded-full bg-pine px-1.5 py-0.5 text-[10px] font-bold leading-none text-ivory">
                    {unreadMessages}
                  </span>
                )}
              </span>
            </NavLink>
            <NavLink to="/profile" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              My Shelf & Profile
            </NavLink>
            <Link
              to="/books/new"
              onClick={() => setMenuOpen(false)}
              className="bb-btn-primary mt-2 w-full"
            >
              + Post a Book
            </Link>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-sand pt-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-pine text-xs font-semibold text-ivory">
                {getInitials(user?.name)}
              </span>
              <div className="text-xs">
                <p className="font-semibold text-espresso">{user?.name}</p>
                <p className="text-stone">{user?.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-terracotta/30 bg-terracotta-soft px-3 py-1.5 text-xs font-semibold text-terracotta-dark"
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
