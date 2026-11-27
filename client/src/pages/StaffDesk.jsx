import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import OverviewTab from './staff/OverviewTab';
import LoansTab from './staff/LoansTab';
import FinesTab from './staff/FinesTab';
import BooksTab from './staff/BooksTab';
import '../styles/members.css';
import '../styles/staff.css';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'loans', label: 'Loans and returns' },
  { key: 'fines', label: 'Fines' },
  { key: 'books', label: 'Books' },
];

export default function StaffDesk() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const requested = searchParams.get('tab');
  const tab = TABS.some((t) => t.key === requested) ? requested : 'overview';

  function selectTab(key) {
    setSearchParams(key === 'overview' ? {} : { tab: key });
  }

  return (
    <div className="container member-page">
      <div className="page-header">
        <h1>Staff desk</h1>
        <p className="page-sub">Signed in as {user.full_name} ({user.role}).</p>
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

      {tab === 'overview' && <OverviewTab />}
      {tab === 'loans' && <LoansTab />}
      {tab === 'fines' && <FinesTab />}
      {tab === 'books' && <BooksTab />}
    </div>
  );
}
