import { useSearchParams } from 'react-router-dom';
import UsersTab from './admin/UsersTab';
import AuditTab from './admin/AuditTab';
import '../styles/members.css';
import '../styles/staff.css';
import '../styles/admin.css';

const TABS = [
  { key: 'users', label: 'Users and roles' },
  { key: 'audit', label: 'Audit log' },
];

export default function AdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const requested = searchParams.get('tab');
  const tab = TABS.some((t) => t.key === requested) ? requested : 'users';

  function selectTab(key) {
    setSearchParams(key === 'users' ? {} : { tab: key });
  }

  return (
    <div className="container member-page">
      <div className="page-header">
        <h1>Administration</h1>
        <p className="page-sub">Manage accounts and roles, and review what staff have done.</p>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? 'tab on' : 'tab'}
            onClick={() => selectTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'users' && <UsersTab />}
      {tab === 'audit' && <AuditTab />}
    </div>
  );
}
