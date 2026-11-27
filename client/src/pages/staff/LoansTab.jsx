import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api';
import { useLoad, useAction } from '../../hooks';
import { formatDate, plural, money } from '../../utils';

const FILTERS = [
  ['active', 'Active'],
  ['overdue', 'Overdue'],
  ['history', 'Returned'],
  ['all', 'All'],
];

export default function LoansTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('status');
  const status = FILTERS.some(([key]) => key === requested) ? requested : 'active';

  const path = status === 'all' ? '/loans' : `/loans?status=${status}`;
  const { data: loans, loading, error, reload } = useLoad(path);
  const { message, busy, run } = useAction();
  const [search, setSearch] = useState('');

  function returnLoan(loan) {
    run(async () => {
      const data = await api(`/loans/${loan.id}/return`, { method: 'PUT' });
      reload();

      let text = `"${loan.title}" was returned by ${loan.full_name}.`;
      if (data.fine_amount > 0) {
        text += ` It was ${plural(data.overdue_days, 'day')} late, so a fine of ${money(data.fine_amount)} was added.`;
      }
      if (data.members_waiting > 0) {
        text += ` ${data.members_waiting} ${data.members_waiting === 1 ? 'member is' : 'members are'} waiting for this book.`;
      }
      return text;
    });
  }

  const text = search.trim().toLowerCase();
  const rows = (loans || []).filter(
    (l) =>
      !text ||
      l.full_name.toLowerCase().includes(text) ||
      l.email.toLowerCase().includes(text) ||
      l.title.toLowerCase().includes(text)
  );

  return (
    <>
      <div className="toolbar">
        <div className="pills" role="group" aria-label="Show loans">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={status === key ? 'pill on' : 'pill'}
              aria-pressed={status === key}
              onClick={() => setSearchParams({ tab: 'loans', status: key })}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="toolbar-search">
          <label htmlFor="loan-search" className="sr-only">Search loans</label>
          <input
            id="loan-search"
            type="text"
            placeholder="Search by member or book"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {message && <div className={`alert alert-${message.type}`} role="status">{message.text}</div>}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading && <p className="center-note">Loading loans…</p>}

      {!loading && loans && rows.length === 0 && (
        <p className="empty-state">No loans match this view.</p>
      )}

      {!loading && rows.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Book</th>
                <th>Borrowed</th>
                <th>Due date</th>
                <th>Status</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((loan) => (
                <tr key={loan.id}>
                  <td>
                    {loan.full_name}
                    <span className="cell-sub">{loan.email}</span>
                  </td>
                  <td>{loan.title}</td>
                  <td>{formatDate(loan.borrowed_at)}</td>
                  <td>{formatDate(loan.due_date)}</td>
                  <td>
                    {loan.status === 'overdue' && (
                      <span className="badge badge-bad">Overdue by {plural(loan.days_overdue, 'day')}</span>
                    )}
                    {loan.status === 'active' && <span className="badge badge-ok">On loan</span>}
                    {loan.status === 'returned' && <span className="badge">Returned {formatDate(loan.returned_at)}</span>}
                  </td>
                  <td className="actions">
                    {loan.status !== 'returned' && (
                      <button type="button" className="btn btn-primary btn-small" onClick={() => returnLoan(loan)} disabled={busy}>
                        Process return
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
