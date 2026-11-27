import { Link } from 'react-router-dom';
import { useLoad } from '../../hooks';
import { formatDate, plural, money } from '../../utils';

export default function OverviewTab() {
  const { data, loading, error } = useLoad('/admin/reports');

  if (loading) return <p className="center-note">Loading the library report…</p>;
  if (error && !data) return <div className="alert alert-error" role="alert">{error}</div>;

  const s = data.summary;
  const top = data.most_borrowed_books;
  const overdue = data.overdue_loans;

  // [label, value, needs attention?]
  const stats = [
    ['Books in the catalog', s.total_books, false],
    ['Copies on the shelf', `${s.available_copies} of ${s.total_copies}`, false],
    ['Registered members', s.registered_members, false],
    ['Loans in progress', s.active_loans, false],
    ['Overdue loans', s.overdue_loans, s.overdue_loans > 0],
    ['Members waiting in queues', s.waiting_reservations, false],
    ['Unpaid fines', money(s.unpaid_fines_total), s.unpaid_fines_total > 0],
  ];

  return (
    <>
      <dl className="stat-list">
        {stats.map(([label, value, warn]) => (
          <div key={label} className="stat">
            <dt>{label}</dt>
            <dd className={warn ? 'warn' : ''}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="two-columns">
        <section>
          <h2>Most borrowed books</h2>
          {top.length === 0 ? (
            <p className="muted">Nothing has been borrowed yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Book</th>
                    <th>Times borrowed</th>
                  </tr>
                </thead>
                <tbody>
                  {top.map((book) => (
                    <tr key={book.id}>
                      <td><Link to={`/books/${book.id}`}>{book.title}</Link></td>
                      <td>{book.times_borrowed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section>
          <h2>Overdue loans</h2>
          {overdue.length === 0 ? (
            <p className="muted">No overdue loans. Everything is on time.</p>
          ) : (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Book</th>
                      <th>Due</th>
                      <th>Late</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overdue.map((loan) => (
                      <tr key={loan.loan_id}>
                        <td>{loan.full_name}</td>
                        <td>{loan.title}</td>
                        <td>{formatDate(loan.due_date)}</td>
                        <td><span className="badge badge-bad">{plural(loan.days_overdue, 'day')}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="table-link">
                <Link to="/staff?tab=loans&status=overdue">Process these returns</Link>
              </p>
            </>
          )}
        </section>
      </div>
    </>
  );
}
