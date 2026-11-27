import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLoad, useAction } from '../hooks';
import { formatDate } from '../utils';
import '../styles/members.css';

export default function MyReservations() {
  const { data: reservations, loading, error, reload } = useLoad('/reservations/my');
  const { message, busy, run } = useAction();

  function cancel(reservation) {
    if (!window.confirm(`Cancel your reservation for "${reservation.title}"?`)) return;
    run(async () => {
      await api(`/reservations/${reservation.id}`, { method: 'DELETE' });
      reload();
      return 'Reservation cancelled.';
    });
  }

  function borrowNow(reservation) {
    run(async () => {
      const data = await api('/loans', { method: 'POST', body: { book_id: reservation.book_id } });
      reload();
      return `You borrowed "${reservation.title}". Please return it by ${formatDate(data.loan.due_date)}.`;
    });
  }

  if (loading) return <p className="center-note">Loading your reservations…</p>;

  if (error && !reservations) {
    return (
      <div className="container page-gap">
        <div className="alert alert-error" role="alert">{error}</div>
      </div>
    );
  }

  const waiting = reservations.filter((r) => r.status === 'waiting');
  const past = reservations.filter((r) => r.status !== 'waiting');

  return (
    <div className="container member-page">
      <div className="page-header">
        <h1>My reservations</h1>
        <p className="page-sub">When a copy comes back, the first member in the queue gets it.</p>
      </div>

      {message && <div className={`alert alert-${message.type}`} role="status">{message.text}</div>}

      <h2>In the queue</h2>
      {waiting.length === 0 ? (
        <div className="empty-state">
          <p>You are not waiting for any book. If every copy of a book is out, you can reserve it from its page.</p>
          <Link to="/books" className="btn btn-primary">Browse the catalog</Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Reserved on</th>
                <th>Your place</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {waiting.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/books/${r.book_id}`}>{r.title}</Link></td>
                  <td>{formatDate(r.created_at)}</td>
                  <td>
                    {r.ready_to_borrow ? (
                      <span className="badge badge-ok">Your turn: a copy is waiting</span>
                    ) : (
                      <span>Number {r.queue_position}</span>
                    )}
                  </td>
                  <td className="actions">
                    {r.ready_to_borrow && (
                      <button type="button" className="btn btn-primary btn-small" onClick={() => borrowNow(r)} disabled={busy}>
                        Borrow now
                      </button>
                    )}{' '}
                    <button type="button" className="btn btn-outline btn-small" onClick={() => cancel(r)} disabled={busy}>
                      Cancel
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {past.length > 0 && (
        <>
          <h2 className="section-gap">Past reservations</h2>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Reserved on</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {past.map((r) => (
                  <tr key={r.id}>
                    <td><Link to={`/books/${r.book_id}`}>{r.title}</Link></td>
                    <td>{formatDate(r.created_at)}</td>
                    <td>
                      <span className={r.status === 'fulfilled' ? 'badge badge-ok' : 'badge'}>
                        {r.status === 'fulfilled' ? 'Borrowed' : 'Cancelled'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
