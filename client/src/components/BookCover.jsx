import { useState } from 'react';

// Shows the cover image if the book has one, otherwise a printed-style cover
export default function BookCover({ book, large = false }) {
  const [broken, setBroken] = useState(false);
  const size = large ? ' cover-large' : '';

  if (book.cover_image && !broken) {
    return (
      <div className={`cover${size}`}>
        <img
          src={book.cover_image}
          alt={`Cover of ${book.title}`}
          onError={() => setBroken(true)}
        />
      </div>
    );
  }

  const authors =
    typeof book.authors === 'string'
      ? book.authors
      : (book.authors || []).map((a) => a.name).join(', ');

  return (
    <div
      className={`cover cover-art cover-${book.id % 4}${size}`}
      role="img"
      aria-label={`Cover of ${book.title}`}
    >
      <span className="cover-rule" />
      <span className="cover-title">{book.title}</span>
      <span className="cover-author">{authors}</span>
    </div>
  );
}
