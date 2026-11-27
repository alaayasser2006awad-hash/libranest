import { useState } from 'react';
import { useLoad } from '../../hooks';
import { formatDateTime } from '../../utils';

const ACTIONS = {
  CREATE_BOOK: 'Added a book',
  UPDATE_BOOK: 'Edited a book',
  DELETE_BOOK: 'Deleted a book',
  MARK_FINE_PAID: 'Marked a fine as paid',
};

const ITEMS = { book: 'Book', user: 'User', fine: 'Fine' };

// CHANGE_ROLE_TO_LIBRARIAN -> "Changed a role to librarian"
function describe(action) {
  if (ACTIONS[action]) return ACTIONS[action];
  if (action.startsWith('CHANGE_ROLE_TO_')) {
    return `Changed a role to ${action.replace('CHANGE_ROLE_TO_', '').toLowerCase()}`;
  }
  return action;
}

export default function AuditTab() {
  const [limit, setLimit] = useState('50');
  const { data: logs, loading, error } = useLoad(`/admin/audit-logs?limit=${limit}`);

  return (
    <>
      <div className="toolbar">
        <p className="toolbar-note">Every book change, fine payment and role change is recorded here.</p>
        <div className="toolbar-filter">
          <label htmlFor="audit-limit">Show the last</label>
          <select id="audit-limit" className="role-select" value={limit} onChange={(e) => setLimit(e.target.value)}>
            <option value="50">50 actions</option>
            <option value="100">100 actions</option>
            <option value="200">200 actions</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading && <p className="center-note">Loading the audit log…</p>}

      {!loading && logs && logs.length === 0 && (
        <p className="empty-state">Nothing has been recorded yet.</p>
      )}

      {!loading && logs && logs.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>What they did</th>
                <th>Item</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{formatDateTime(log.created_at)}</td>
                  <td>
                    {log.user_name || 'Unknown user'}
                    {log.user_email && <span className="cell-sub">{log.user_email}</span>}
                  </td>
                  <td>{describe(log.action)}</td>
                  <td>{log.entity ? `${ITEMS[log.entity] || log.entity} #${log.entity_id}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
