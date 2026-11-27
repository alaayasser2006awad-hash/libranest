import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLoad, useAction } from '../hooks';
import { formatDate, plural, money } from '../utils';
import '../styles/members.css';

export default function MyLoans() {
  const { data: loans, loading, error, reload } = useLoad('/loans/my');
  const { message, busy, run } = useAction();
  const [tab, setTab] = useState('current');

  function renew(loan) {
    run(async () => {
      const data = await api(`/loans/${loan.id}/renew`, { method: 'POST' });
      reload();
      return `Renewed. "${loan.title}" is now due on ${formatDate(data.due_date)}.`;
    });
  }

  if (loading) return <p className="center-note">Loading your loans…</p>;

  if (error && !loans) {
    return (
      <div className="container page-gap">
        <div className="alert alert-error" role="alert">{error}</div>
      </div>
    );
  }

  const current = loans.filter((l) => l.status !== 'returned');
  const history = loans.filter((l) => l.status === 'returned');
  const overdueCount = current.filter((l) => l.status === 'overdue').length;

  return (
    <div className="container member-page">
      <div className="page-header">
        <h1>My loans</h1>
        <p className="page-sub">Books you have borrowed, and everything you have returned.</p>
      </div>

      {overdueCount > 0 && (
        <div className="alert alert-error" role="alert">
          You have {plural(overdueCount, 'overdue book')}. Please return {overdueCount === 1 ? 'it' : 'them'} to the
          library. You cannot borrow until then.
        </div>
      )}
      {message && <div className={`alert alert-${message.type}`} role="status">{message.text}</div>}

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'current'}
          className={tab === 'current' ? 'tab on' : 'tab'}
          onClick={() => setTab('current')}
        >
          On loan ({current.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          className={tab === 'history' ? 'tab on' : 'tab'}
          onClick={() => setTab('history')}
        >
          History ({history.length})
        </button>
      </div>

      {tab === 'current' && current.length === 0 && (
        <div className="empty-state">
          <p>You have no books on loan.</p>
          <Link to="/books" className="btn btn-primary">Browse the catalog</Link>
        </div>
      )}

      {tab === 'current' && current.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Borrowed</th>
                <th>Due date</th>
                <th>Status</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {current.map((loan) => (
                <tr key={loan.id}>
                  <td><Link to={`/books/${loan.book_id}`}>{loan.title}</Link></td>
                  <td>{formatDate(loan.borrowed_at)}</td>
                  <td>{formatDate(loan.due_date)}</td>
                  <td>
                    {loan.status === 'overdue' ? (
                      <span className="badge badge-bad">Overdue by {plural(loan.days_overdue, 'day')}</span>
                    ) : (
                      <span className="badge badge-ok">On loan</span>
                    )}
                  </td>
                  <td className="actions">
                    {loan.renewed && <span className="muted">Renewed once</span>}
                    {!loan.renewed && loan.status === 'overdue' && <span className="muted">Return it to the library</span>}
                    {!loan.renewed && loan.status !== 'overdue' && (
                      <button type="button" className="btn btn-outline btn-small" onClick={() => renew(loan)} disabled={busy}>
                        Renew
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'history' && history.length === 0 && (
        <div className="empty-state"><p>Books you return will appear here.</p></div>
      )}

      {tab === 'history' && history.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Borrowed</th>
                <th>Returned</th>
                <th>Fine</th>
              </tr>
            </thead>
            <tbody>
              {history.map((loan) => (
                <tr key={loan.id}>
                  <td><Link to={`/books/${loan.book_id}`}>{loan.title}</Link></td>
                  <td>{formatDate(loan.borrowed_at)}</td>
                  <td>{formatDate(loan.returned_at)}</td>
                  <td>
                    {loan.fine_amount ? (
                      <>
                        {money(loan.fine_amount)}{' '}
                        <span className={loan.fine_paid ? 'badge badge-ok' : 'badge badge-bad'}>
                          {loan.fine_paid ? 'Paid' : 'Unpaid'}
                        </span>
                      </>
                    ) : (
                      <span className="muted">None</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
