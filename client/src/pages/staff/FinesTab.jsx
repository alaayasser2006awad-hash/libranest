import { useState } from 'react';
import { api } from '../../api';
import { useLoad, useAction } from '../../hooks';
import { plural, money } from '../../utils';

const FILTERS = [
  ['unpaid', 'Unpaid'],
  ['paid', 'Paid'],
  ['all', 'All'],
];

const PATHS = {
  unpaid: '/fines?paid=false',
  paid: '/fines?paid=true',
  all: '/fines',
};

export default function FinesTab() {
  const [filter, setFilter] = useState('unpaid');
  const { data: fines, loading, error, reload } = useLoad(PATHS[filter]);
  const { message, busy, run } = useAction();

  function markPaid(fine) {
    if (!window.confirm(`Mark the fine of ${money(fine.amount)} from ${fine.full_name} as paid?`)) return;
    run(async () => {
      await api(`/fines/${fine.id}/pay`, { method: 'PUT' });
      reload();
      return `The fine of ${money(fine.amount)} from ${fine.full_name} is marked as paid.`;
    });
  }

  const owed = (fines || []).filter((f) => !f.is_paid).reduce((sum, f) => sum + f.amount, 0);

  return (
    <>
      <div className="toolbar">
        <div className="pills" role="group" aria-label="Show fines">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={filter === key ? 'pill on' : 'pill'}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
        {fines && owed > 0 && <p className="toolbar-note">Unpaid in this list: <strong>{money(owed)}</strong></p>}
      </div>

      {message && <div className={`alert alert-${message.type}`} role="status">{message.text}</div>}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading && <p className="center-note">Loading fines…</p>}

      {!loading && fines && fines.length === 0 && (
        <p className="empty-state">
          {filter === 'unpaid' ? 'No unpaid fines. Nobody owes anything.' : 'No fines to show.'}
        </p>
      )}

      {!loading && fines && fines.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Book</th>
                <th>Days late</th>
                <th>Amount</th>
                <th>Status</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {fines.map((fine) => (
                <tr key={fine.id}>
                  <td>
                    {fine.full_name}
                    <span className="cell-sub">{fine.email}</span>
                  </td>
                  <td>{fine.title}</td>
                  <td>{plural(fine.overdue_days, 'day')}</td>
                  <td>{money(fine.amount)}</td>
                  <td>
                    {fine.is_paid ? (
                      <span className="badge badge-ok">Paid</span>
                    ) : (
                      <span className="badge badge-bad">Unpaid</span>
                    )}
                  </td>
                  <td className="actions">
                    {!fine.is_paid && (
                      <button type="button" className="btn btn-primary btn-small" onClick={() => markPaid(fine)} disabled={busy}>
                        Mark as paid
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
