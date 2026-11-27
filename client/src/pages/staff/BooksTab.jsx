import { useState } from 'react';
import { api } from '../../api';
import { useLoad, useAction } from '../../hooks';

// ---------- The add / edit form ----------
function BookForm({ book, categories, onCancel, onSaved }) {
  const isNew = !book;

  const [form, setForm] = useState({
    title: book ? book.title : '',
    authors: book ? book.authors.map((a) => a.name).join(', ') : '',
    category_id: book && book.category_id ? String(book.category_id) : '',
    isbn: (book && book.isbn) || '',
    publisher: (book && book.publisher) || '',
    publication_year: book && book.publication_year ? String(book.publication_year) : '',
    cover_image: (book && book.cover_image) || '',
    description: (book && book.description) || '',
    copies: isNew ? '1' : '0',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function change(field) {
    return (event) => setForm({ ...form, [field]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const authors = form.authors.split(',').map((a) => a.trim()).filter(Boolean);
    if (authors.length === 0) {
      setError('Add at least one author. Separate several authors with commas.');
      return;
    }

    const body = {
      title: form.title,
      authors,
      category_id: form.category_id ? Number(form.category_id) : null,
      isbn: form.isbn,
      publisher: form.publisher,
      publication_year: form.publication_year ? Number(form.publication_year) : null,
      cover_image: form.cover_image,
      description: form.description,
    };
    const count = Number(form.copies || 0);
    if (isNew) body.copies = count;
    else body.add_copies = count;

    setBusy(true);
    try {
      if (isNew) {
        await api('/books', { method: 'POST', body });
        onSaved(`"${form.title}" was added to the catalog.`);
      } else {
        await api(`/books/${book.id}`, { method: 'PUT', body });
        onSaved(`"${form.title}" was updated.`);
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="book-form" onSubmit={handleSubmit}>
      <h2>{isNew ? 'Add a book' : `Edit "${book.title}"`}</h2>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <div className="book-form-grid">
        <div className="field wide">
          <label htmlFor="b-title">Title</label>
          <input id="b-title" type="text" required maxLength="200" value={form.title} onChange={change('title')} />
        </div>

        <div className="field wide">
          <label htmlFor="b-authors">Authors</label>
          <input id="b-authors" type="text" required value={form.authors} onChange={change('authors')} />
          <p className="hint">Separate several authors with commas.</p>
        </div>

        <div className="field">
          <label htmlFor="b-category">Category</label>
          <select id="b-category" value={form.category_id} onChange={change('category_id')}>
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="b-year">Publication year</label>
          <input id="b-year" type="number" min="1000" max="2100" value={form.publication_year} onChange={change('publication_year')} />
        </div>

        <div className="field">
          <label htmlFor="b-isbn">ISBN</label>
          <input id="b-isbn" type="text" maxLength="20" value={form.isbn} onChange={change('isbn')} />
        </div>

        <div className="field">
          <label htmlFor="b-publisher">Publisher</label>
          <input id="b-publisher" type="text" maxLength="100" value={form.publisher} onChange={change('publisher')} />
        </div>

        <div className="field wide">
          <label htmlFor="b-cover">Cover image link (optional)</label>
          <input id="b-cover" type="text" maxLength="255" value={form.cover_image} onChange={change('cover_image')} />
        </div>

        <div className="field wide">
          <label htmlFor="b-description">Description</label>
          <textarea id="b-description" rows="4" maxLength="5000" value={form.description} onChange={change('description')} />
        </div>

        <div className="field">
          <label htmlFor="b-copies">{isNew ? 'Number of copies' : 'Copies to add'}</label>
          <input
            id="b-copies"
            type="number"
            min={isNew ? 1 : 0}
            max="50"
            value={form.copies}
            onChange={change('copies')}
          />
          {!isNew && <p className="hint">Leave at 0 to keep the current copies.</p>}
        </div>
      </div>

      <div className="form-buttons">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Saving…' : isNew ? 'Add book' : 'Save changes'}
        </button>
        <button type="button" className="btn btn-outline" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}

// ---------- The book list ----------
export default function BooksTab() {
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null = list, 'new' = add form, a book = edit form
  const [savedText, setSavedText] = useState('');

  const { data: categories } = useLoad('/categories');
  const path = `/books?limit=10&page=${page}${query ? `&title=${encodeURIComponent(query)}` : ''}`;
  const { data, loading, error, reload } = useLoad(path);
  const { message, busy, run } = useAction();

  function search(event) {
    event.preventDefault();
    setQuery(input.trim());
    setPage(1);
  }

  function startEdit(book) {
    setSavedText('');
    run(async () => {
      // The list does not include every field, so load the full book first
      const full = await api(`/books/${book.id}`);
      setEditing(full);
    });
  }

  function remove(book) {
    if (!window.confirm(`Delete "${book.title}" and all its copies? This cannot be undone.`)) return;
    setSavedText('');
    run(async () => {
      await api(`/books/${book.id}`, { method: 'DELETE' });
      if (data.books.length === 1 && page > 1) setPage(page - 1);
      reload();
      return `"${book.title}" was deleted.`;
    });
  }

  function handleSaved(text) {
    setEditing(null);
    setSavedText(text);
    reload();
  }

  if (editing) {
    return (
      <BookForm
        key={editing === 'new' ? 'new' : editing.id}
        book={editing === 'new' ? null : editing}
        categories={categories || []}
        onCancel={() => setEditing(null)}
        onSaved={handleSaved}
      />
    );
  }

  return (
    <>
      <div className="toolbar">
        <form className="toolbar-search" onSubmit={search} role="search">
          <label htmlFor="book-search" className="sr-only">Search books by title</label>
          <input
            id="book-search"
            type="text"
            placeholder="Search by title"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" className="btn btn-outline">Search</button>
        </form>

        <button type="button" className="btn btn-primary" onClick={() => { setSavedText(''); setEditing('new'); }}>
          Add a book
        </button>
      </div>

      {savedText && <div className="alert alert-success" role="status">{savedText}</div>}
      {message && <div className={`alert alert-${message.type}`} role="status">{message.text}</div>}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading && <p className="center-note">Loading books…</p>}

      {!loading && data && data.books.length === 0 && (
        <p className="empty-state">No books found.</p>
      )}

      {!loading && data && data.books.length > 0 && (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Authors</th>
                  <th>Category</th>
                  <th>On the shelf</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {data.books.map((book) => (
                  <tr key={book.id}>
                    <td>{book.title}</td>
                    <td>{book.authors}</td>
                    <td>{book.category || <span className="muted">None</span>}</td>
                    <td>{book.available_copies} of {book.total_copies}</td>
                    <td className="actions">
                      <button type="button" className="btn btn-outline btn-small" onClick={() => startEdit(book)} disabled={busy}>
                        Edit
                      </button>{' '}
                      <button type="button" className="btn btn-outline btn-small danger" onClick={() => remove(book)} disabled={busy}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.total_pages > 1 && (
            <nav className="pagination" aria-label="Pages">
              <button type="button" className="btn btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </button>
              <span>Page {data.page} of {data.total_pages}</span>
              <button type="button" className="btn btn-outline" disabled={page >= data.total_pages} onClick={() => setPage(page + 1)}>
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </>
  );
}
