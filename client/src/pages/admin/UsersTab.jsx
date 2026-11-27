import { useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useLoad, useAction } from '../../hooks';
import { formatDate } from '../../utils';

const ROLES = [
  ['member', 'Member'],
  ['librarian', 'Librarian'],
  ['admin', 'Administrator'],
];

const ROLE_BADGE = {
  member: 'badge',
  librarian: 'badge badge-ok',
  admin: 'badge badge-warn',
};

export default function UsersTab() {
  const { user: me } = useAuth();
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);

  const params = new URLSearchParams({ limit: '15', page: String(page) });
  if (query) params.set('q', query);
  if (role) params.set('role', role);

  const { data, loading, error, reload } = useLoad(`/admin/users?${params.toString()}`);
  const { message, busy, run } = useAction();

  function search(event) {
    event.preventDefault();
    setQuery(input.trim());
    setPage(1);
  }

  function changeRole(user, newRole) {
    if (newRole === user.role) return;
    if (!window.confirm(`Change ${user.full_name} from ${user.role} to ${newRole}?`)) return;

    run(async () => {
      await api(`/admin/users/${user.id}/role`, { method: 'PUT', body: { role: newRole } });
      reload();
      return `${user.full_name}'s role is now ${newRole}. They must log in again to get the new permissions.`;
    });
  }

  return (
    <>
      <div className="toolbar">
        <form className="toolbar-search" onSubmit={search} role="search">
          <label htmlFor="user-search" className="sr-only">Search users by name or email</label>
          <input
            id="user-search"
            type="text"
            placeholder="Search by name or email"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" className="btn btn-outline">Search</button>
        </form>

        <div className="toolbar-filter">
          <label htmlFor="role-filter">Show</label>
          <select
            id="role-filter"
            className="role-select"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All roles</option>
            {ROLES.map(([key, label]) => (
              <option key={key} value={key}>{label}s</option>
            ))}
          </select>
        </div>
      </div>

      {message && <div className={`alert alert-${message.type}`} role="status">{message.text}</div>}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {loading && <p className="center-note">Loading users…</p>}

      {!loading && data && data.users.length === 0 && (
        <p className="empty-state">No users match this search.</p>
      )}

      {!loading && data && data.users.length > 0 && (
        <>
          <p className="result-count" aria-live="polite">
            {data.total} {data.total === 1 ? 'user' : 'users'}
          </p>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Loans in progress</th>
                  <th>Change role</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      {u.full_name}
                      <span className="cell-sub">{u.email}</span>
                    </td>
                    <td><span className={ROLE_BADGE[u.role]}>{u.role}</span></td>
                    <td>{formatDate(u.created_at)}</td>
                    <td>{u.active_loans}</td>
                    <td>
                      {u.id === me.id ? (
                        <span className="muted">This is you</span>
                      ) : (
                        <select
                          className="role-select"
                          value={u.role}
                          onChange={(e) => changeRole(u, e.target.value)}
                          disabled={busy}
                          aria-label={`Role for ${u.full_name}`}
                        >
                          {ROLES.map(([key, label]) => (
                            <option key={key} value={key}>{label}</option>
                          ))}
                        </select>
                      )}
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
