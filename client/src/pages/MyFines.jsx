import { Link } from 'react-router-dom';
import { useLoad } from '../hooks';
import { formatDate, plural, money } from '../utils';
import '../styles/members.css';

export default function MyFines() {
  const { data, loading, error } = useLoad('/fines/my');

  if (loading) return <p className="center-note">Loading your fines…</p>;

  if (error && !data) {
    return (
      <div className="container page-gap">
        <div className="alert alert-error" role="alert">{error}</div>
      </div>
    );
  }

  const { total_unpaid: totalUnpaid, fines } = data;

  return (
    <div className="container member-page">
      <div className="page-header">
        <h1>My fines</h1>
        <p className="page-sub">A fine is added when a book comes back after its due date.</p>
      </div>

      {totalUnpaid > 0 ? (
        <div className="alert alert-error owed" role="status">
          <strong>You owe {money(totalUnpaid)}.</strong> Pay at the library desk, where a librarian marks the fine as
          paid. You cannot borrow new books until all fines are paid.
        </div>
      ) : (
        <div className="alert alert-success" role="status">You do not owe anything. Thank you for returning on time.</div>
      )}

      {fines.length === 0 ? (
        <div className="empty-state">
          <p>You have never been fined.</p>
          <Link to="/books" className="btn btn-primary">Browse the catalog</Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Due date</th>
                <th>Returned</th>
                <th>Days late</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {fines.map((fine) => (
                <tr key={fine.id}>
                  <td>{fine.title}</td>
                  <td>{formatDate(fine.due_date)}</td>
                  <td>{formatDate(fine.returned_at)}</td>
                  <td>{plural(fine.overdue_days, 'day')}</td>
                  <td>{money(fine.amount)}</td>
                  <td>
                    {fine.is_paid ? (
                      <span className="badge badge-ok">Paid {formatDate(fine.paid_at)}</span>
                    ) : (
                      <span className="badge badge-bad">Unpaid</span>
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
