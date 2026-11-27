import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const SPINES = 13;

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');

  function handleSearch(event) {
    event.preventDefault();
    const query = title.trim();
    navigate(query ? `/books?title=${encodeURIComponent(query)}` : '/books');
  }

  const firstName = user ? user.full_name.split(' ')[0] : '';

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>Find your next book, and see if it is on the shelf.</h1>
            <p className="lead">
              {user
                ? `Welcome back, ${firstName}. Search the catalog, check your due dates, or pick up where you left off.`
                : 'Search the catalog, borrow what is available, and reserve what is not. Everything about your loans stays in one place.'}
            </p>

            <form className="search-box" onSubmit={handleSearch} role="search">
              <label htmlFor="home-search" className="sr-only">Search by title</label>
              <input
                id="home-search"
                type="text"
                placeholder="Search by title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <button type="submit" className="btn btn-gold">Search the catalog</button>
            </form>

            <div className="hero-actions">
              {user ? (
                <>
                  <Link to="/my-loans" className="btn btn-outline-light">My loans</Link>
                  <Link to="/wishlist" className="btn btn-outline-light">My wishlist</Link>
                </>
              ) : (
                <>
                  <Link to="/register" className="btn btn-outline-light">Create an account</Link>
                  <Link to="/login" className="btn btn-outline-light">Log in</Link>
                </>
              )}
            </div>
          </div>

          <div className="hero-shelf" aria-hidden="true">
            <div className="spines">
              {Array.from({ length: SPINES }).map((_, i) => (
                <span key={i} className="spine" />
              ))}
            </div>
          </div>
        </div>
        <div className="hero-board" />
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section-title">How borrowing works</h2>
          <div className="rules-grid">
            <div className="rule">
              <h3>Find it</h3>
              <p>
                Search by title, author, category or year, and filter by what is on the shelf
                right now.
              </p>
            </div>
            <div className="rule">
              <h3>Borrow or reserve</h3>
              <p>
                Take any available copy. If every copy is out, join the reservation queue and you
                are first in line when one comes back.
              </p>
            </div>
            <div className="rule">
              <h3>Return it, or renew once</h3>
              <p>
                Borrow up to 3 books for 14 days each. Renew once for 7 more days if nobody is
                waiting. Late returns cost 0.50 per day.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
