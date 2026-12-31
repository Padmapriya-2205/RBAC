import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api';
import { PageState } from '../components/PageState';

type Summary = {
  users: number;
  roles: number;
  modules: number;
  permissions: number;
};

export function DashboardPage() {
  const [summary, setSummary] = useState<Summary>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<Summary>('/dashboard/summary')
      .then(({ data }) => setSummary(data))
      .catch((reason: unknown) => setError(errorMessage(reason)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <h1 className="page-heading">Dashboard</h1>
      <p className="page-subtitle">A live overview of the records in your PostgreSQL RBAC database.</p>
      <PageState loading={loading} error={error} />
      {summary && (
        <div className="grid stats-grid">
          {Object.entries({
            Users: summary.users,
            Roles: summary.roles,
            Modules: summary.modules,
            'Permission mappings': summary.permissions,
          }).map(([label, value]) => (
            <section className="card stat-card" key={label}>
              <span className="stat-label">{label}</span>
              <strong className="stat-value">{value}</strong>
            </section>
          ))}
        </div>
      )}
      <section className="card">
        <h2 className="section-title">How access is evaluated</h2>
        <p className="muted">
          Each protected request is authorized by the backend using the user’s current
          role assignments and permission mappings. The UI never grants access locally.
        </p>
      </section>
    </>
  );
}
