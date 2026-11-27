import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function BookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="28"
      height="28"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
      <path d="M4 5.5v16" />
      <path d="M9 7.5h7" />
    </svg>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const isStaff = user && (user.role === 'librarian' || user.role === 'admin');
  const isAdmin = user && user.role === 'admin';

  function close() {
    setOpen(false);
  }

  async function handleLogout() {
    await logout();
    close();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={close}>
          <BookIcon />
          <span>LibraNest</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Close' : 'Menu'}
        </button>

        <div className={`nav-collapse${open ? ' open' : ''}`}>
          <nav className="nav-links" aria-label="Main">
            <NavLink to="/books" onClick={close}>Catalog</NavLink>
            {user && (
              <>
                <NavLink to="/my-loans" onClick={close}>My loans</NavLink>
                <NavLink to="/my-reservations" onClick={close}>Reservations</NavLink>
                <NavLink to="/my-fines" onClick={close}>Fines</NavLink>
                <NavLink to="/wishlist" onClick={close}>Wishlist</NavLink>
              </>
            )}
            {isStaff && <NavLink to="/staff" onClick={close}>Staff desk</NavLink>}
            {isAdmin && <NavLink to="/admin" onClick={close}>Administration</NavLink>}
          </nav>

          <div className="nav-user">
            {user ? (
              <>
                <span className="user-chip">
                  {user.full_name}
                  <small>{user.role}</small>
                </span>
                <button type="button" className="btn btn-outline-light" onClick={handleLogout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-light" onClick={close}>Log in</Link>
                <Link to="/register" className="btn btn-gold" onClick={close}>Create account</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
