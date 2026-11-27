import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLoad, useAction } from '../hooks';
import BookCover from '../components/BookCover';
import '../styles/catalog.css';
import '../styles/members.css';

export default function Wishlist() {
  const { data: books, loading, error, reload } = useLoad('/wishlist');
  const { message, busy, run } = useAction();

  function remove(book) {
    run(async () => {
      await api(`/wishlist/${book.id}`, { method: 'DELETE' });
      reload();
      return `Removed "${book.title}" from your wishlist.`;
    });
  }

  if (loading) return <p className="center-note">Loading your wishlist…</p>;

  if (error && !books) {
    return (
      <div className="container page-gap">
        <div className="alert alert-error" role="alert">{error}</div>
      </div>
    );
  }

  return (
    <div className="container member-page">
      <div className="page-header">
        <h1>My wishlist</h1>
        <p className="page-sub">Books you want to read later. Only you can see this list.</p>
      </div>

      {message && <div className={`alert alert-${message.type}`} role="status">{message.text}</div>}

      {books.length === 0 ? (
        <div className="empty-state">
          <p>Your wishlist is empty. Open any book and choose “Add to wishlist”.</p>
          <Link to="/books" className="btn btn-primary">Browse the catalog</Link>
        </div>
      ) : (
        <div className="book-grid">
          {books.map((book) => (
            <article key={book.id} className="book-card">
              <Link to={`/books/${book.id}`} className="book-card-cover" tabIndex={-1} aria-hidden="true">
                <BookCover book={book} />
                <div className="ledge" />
              </Link>

              <h3 className="book-card-title">
                <Link to={`/books/${book.id}`}>{book.title}</Link>
              </h3>
              <p className="book-card-meta">{book.authors || 'Unknown author'}</p>

              <span className={`badge ${book.available_copies > 0 ? 'badge-ok' : 'badge-warn'}`}>
                {book.available_copies > 0 ? 'On the shelf now' : 'All copies out'}
              </span>

              <div className="card-actions">
                <Link to={`/books/${book.id}`} className="btn btn-primary btn-small">View book</Link>
                <button type="button" className="btn btn-outline btn-small" onClick={() => remove(book)} disabled={busy}>
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
