import { Link } from 'react-router-dom';
import BookCover from './BookCover';

export default function BookCard({ book }) {
  const inStock = book.available_copies > 0;
  const details = [book.category, book.publication_year].filter(Boolean).join(', ');

  return (
    <article className="book-card">
      <Link to={`/books/${book.id}`} className="book-card-cover" tabIndex={-1} aria-hidden="true">
        <BookCover book={book} />
        <div className="ledge" />
      </Link>

      <h3 className="book-card-title">
        <Link to={`/books/${book.id}`}>{book.title}</Link>
      </h3>
      <p className="book-card-meta">{book.authors || 'Unknown author'}</p>
      {details && <p className="book-card-meta">{details}</p>}

      <span className={`badge ${inStock ? 'badge-ok' : 'badge-warn'}`}>
        {inStock ? `${book.available_copies} of ${book.total_copies} available` : 'All copies out'}
      </span>
    </article>
  );
}
