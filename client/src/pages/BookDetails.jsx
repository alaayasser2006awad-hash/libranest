import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import BookCover from '../components/BookCover';
import Stars from '../components/Stars';
import '../styles/catalog.css';

function ReviewForm({ bookId, onSaved }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setDone('');

    if (rating < 1) {
      setError('Choose a rating from 1 to 5 stars.');
      return;
    }

    setBusy(true);
    try {
      const data = await api(`/books/${bookId}/reviews`, { method: 'POST', body: { rating, comment } });
      setDone(`${data.message}.`);
      onSaved();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <h3>Write a review</h3>
      <p className="hint">You can review a book after you have borrowed and returned it.</p>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {done && <div className="alert alert-success" role="status">{done}</div>}

      <div className="field">
        <span className="label-text" id="rating-label">Your rating</span>
        <div className="star-input" role="group" aria-labelledby="rating-label">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={n <= rating ? 'star-btn on' : 'star-btn'}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              aria-pressed={n === rating}
              onClick={() => setRating(n)}
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="review-comment">Comment (optional)</label>
        <textarea
          id="review-comment"
          rows="3"
          maxLength="2000"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>

      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? 'Saving…' : 'Save review'}
      </button>
    </form>
  );
}

export default function BookDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }
  const [busy, setBusy] = useState(false);
  const [inWishlist, setInWishlist] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Load the book (again after every action, so the numbers stay correct)
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await api(`/books/${id}`, { auth: false });
        if (!cancelled) {
          setBook(data);
          setError('');
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  // Is this book in the logged-in member's wishlist?
  useEffect(() => {
    let cancelled = false;
    async function loadWishlist() {
      if (!user) {
        setInWishlist(false);
        return;
      }
      try {
        const list = await api('/wishlist');
        if (!cancelled) setInWishlist(list.some((b) => b.id === Number(id)));
      } catch {
        // the page still works without this information
      }
    }
    loadWishlist();
    return () => {
      cancelled = true;
    };
  }, [user, id]);

  async function runAction(action) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
    setBusy(false);
  }

  function borrow() {
    runAction(async () => {
      const data = await api('/loans', { method: 'POST', body: { book_id: book.id } });
      setMessage({ type: 'success', text: `You borrowed this book. Please return it by ${data.loan.due_date}.` });
      setReloadKey((k) => k + 1);
    });
  }

  function reserve() {
    runAction(async () => {
      const data = await api('/reservations', { method: 'POST', body: { book_id: book.id } });
      setMessage({
        type: 'success',
        text: `Reserved. You are number ${data.reservation.queue_position} in the queue.`,
      });
      setReloadKey((k) => k + 1);
    });
  }

  function toggleWishlist() {
    runAction(async () => {
      if (inWishlist) {
        await api(`/wishlist/${book.id}`, { method: 'DELETE' });
        setInWishlist(false);
        setMessage({ type: 'success', text: 'Removed from your wishlist.' });
      } else {
        await api('/wishlist', { method: 'POST', body: { book_id: book.id } });
        setInWishlist(true);
        setMessage({ type: 'success', text: 'Added to your wishlist.' });
      }
    });
  }

  if (loading) return <p className="center-note">Loading book…</p>;

  if (error && !book) {
    return (
      <div className="container page-gap">
        <div className="alert alert-error" role="alert">{error}</div>
        <Link to="/books" className="btn btn-outline">Back to the catalog</Link>
      </div>
    );
  }

  const inStock = book.available_copies > 0;
  const authorNames = book.authors.map((a) => a.name).join(', ');
  const facts = [
    ['Category', book.category],
    ['Publisher', book.publisher],
    ['Year', book.publication_year],
    ['ISBN', book.isbn],
  ].filter(([, value]) => value);

  return (
    <div className="container page-gap">
      <p className="back-link"><Link to="/books">Back to the catalog</Link></p>

      <div className="details">
        <div className="details-cover">
          <BookCover book={book} large />
          <div className="ledge" />
        </div>

        <div className="details-info">
          <h1>{book.title}</h1>
          <p className="details-authors">by {authorNames || 'an unknown author'}</p>

          <div className="rating-line">
            <Stars value={book.average_rating} />
            <span>
              {book.review_count > 0
                ? `${book.average_rating} from ${book.review_count} ${book.review_count === 1 ? 'review' : 'reviews'}`
                : 'No reviews yet'}
            </span>
          </div>

          {facts.length > 0 && (
            <dl className="facts">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {book.description && <p className="details-description">{book.description}</p>}

          <p>
            <span className={`badge ${inStock ? 'badge-ok' : 'badge-warn'}`}>
              {inStock
                ? `${book.available_copies} of ${book.total_copies} copies available`
                : `All ${book.total_copies} copies are out`}
            </span>
          </p>

          {message && (
            <div className={`alert alert-${message.type}`} role="status">{message.text}</div>
          )}

          {user ? (
            <div className="details-actions">
              {inStock ? (
                <button type="button" className="btn btn-primary" onClick={borrow} disabled={busy}>
                  Borrow this book
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={reserve} disabled={busy}>
                  Reserve this book
                </button>
              )}
              <button type="button" className="btn btn-outline" onClick={toggleWishlist} disabled={busy}>
                {inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              </button>
            </div>
          ) : (
            <p>
              <Link to="/login" state={{ from: `/books/${book.id}` }} className="btn btn-primary">
                Log in to borrow, reserve or review
              </Link>
            </p>
          )}
        </div>
      </div>

      <section className="reviews">
        <h2>Reviews</h2>

        {book.reviews.length === 0 ? (
          <p className="empty-line">Nobody has reviewed this book yet.</p>
        ) : (
          <ul className="review-list">
            {book.reviews.map((review) => (
              <li key={review.id} className="review">
                <div className="review-head">
                  <Stars value={review.rating} />
                  <strong>{review.full_name}</strong>
                  <span className="review-date">{new Date(review.created_at).toLocaleDateString()}</span>
                </div>
                {review.comment && <p>{review.comment}</p>}
              </li>
            ))}
          </ul>
        )}

        {user && <ReviewForm bookId={book.id} onSaved={() => setReloadKey((k) => k + 1)} />}
      </section>
    </div>
  );
}
