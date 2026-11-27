import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import BookCard from '../components/BookCard';
import '../styles/catalog.css';

// The filter form. It is remounted (key) whenever the URL changes,
// so it always starts from the filters that are in the address bar.
function FilterForm({ initial, categories, onApply, onClear }) {
  const [title, setTitle] = useState(initial.title || '');
  const [author, setAuthor] = useState(initial.author || '');
  const [category, setCategory] = useState(initial.category || '');
  const [year, setYear] = useState(initial.year || '');
  const [available, setAvailable] = useState(initial.available === 'true');

  function handleSubmit(event) {
    event.preventDefault();
    onApply({ title, author, category, year, available });
  }

  return (
    <form className="filters" onSubmit={handleSubmit} role="search">
      <div className="filters-grid">
        <div className="field">
          <label htmlFor="f-title">Title</label>
          <input id="f-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="f-author">Author</label>
          <input id="f-author" type="text" value={author} onChange={(e) => setAuthor(e.target.value)} />
        </div>

        <div className="field">
          <label htmlFor="f-category">Category</label>
          <select id="f-category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="f-year">Publication year</label>
          <input id="f-year" type="number" min="1000" max="2100" value={year} onChange={(e) => setYear(e.target.value)} />
        </div>
      </div>

      <div className="filters-actions">
        <label className="check">
          <input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} />
          Only books on the shelf now
        </label>
        <div className="filters-buttons">
          <button type="submit" className="btn btn-primary">Search</button>
          <button type="button" className="btn btn-outline" onClick={onClear}>Clear filters</button>
        </div>
      </div>
    </form>
  );
}

export default function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const queryString = searchParams.toString();

  // Categories for the filter menu (loaded once)
  useEffect(() => {
    api('/categories', { auth: false })
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  // Books: loaded again every time the filters or the page change
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await api(`/books${queryString ? `?${queryString}` : ''}`, { auth: false });
        if (!cancelled) setResult(data);
      } catch (err) {
        if (!cancelled) {
          setResult(null);
          setError(err.message);
        }
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [queryString]);

  function applyFilters(values) {
    const next = new URLSearchParams();
    if (values.title.trim()) next.set('title', values.title.trim());
    if (values.author.trim()) next.set('author', values.author.trim());
    if (values.category) next.set('category', values.category);
    if (String(values.year).trim()) next.set('year', String(values.year).trim());
    if (values.available) next.set('available', 'true');
    setSearchParams(next);
  }

  function clearFilters() {
    setSearchParams({});
  }

  function goToPage(n) {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(n));
    setSearchParams(next);
    window.scrollTo({ top: 0 });
  }

  const currentPage = result ? result.page : 1;

  return (
    <div className="container catalog">
      <div className="page-header">
        <h1>Catalog</h1>
        <p className="page-sub">Browse every book in the library and see what is on the shelf.</p>
      </div>

      <FilterForm
        key={queryString}
        initial={Object.fromEntries(searchParams)}
        categories={categories}
        onApply={applyFilters}
        onClear={clearFilters}
      />

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading && <p className="center-note">Loading books…</p>}

      {!loading && result && result.books.length === 0 && (
        <div className="empty-state">
          <p>No books match these filters. Try fewer filters or a shorter title.</p>
          <button type="button" className="btn btn-outline" onClick={clearFilters}>Clear filters</button>
        </div>
      )}

      {!loading && result && result.books.length > 0 && (
        <>
          <p className="result-count" aria-live="polite">
            {result.total} {result.total === 1 ? 'book' : 'books'} found
          </p>

          <div className="book-grid">
            {result.books.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>

          {result.total_pages > 1 && (
            <nav className="pagination" aria-label="Pages">
              <button
                type="button"
                className="btn btn-outline"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
              >
                Previous
              </button>
              <span>Page {currentPage} of {result.total_pages}</span>
              <button
                type="button"
                className="btn btn-outline"
                disabled={currentPage >= result.total_pages}
                onClick={() => goToPage(currentPage + 1)}
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
