import { useEffect, useState } from 'react';
import axios from 'axios';
import { api, errorMessage } from '../api';
import type { Module, User, UserPermissions } from '../api';
import { PageState } from '../components/PageState';

type RequestResult = { status: number | 'Network error'; body: unknown };

export function AuthorizationPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [roles, setRoles] = useState<User['roles']>([]);
  const [permissions, setPermissions] = useState<UserPermissions>();
  const [result, setResult] = useState<RequestResult>();
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState('');

  async function loadUser(id: string) {
    setSelectedId(id);
    setResult(undefined);
    if (id) localStorage.setItem('rbac-user-id', id);
    else localStorage.removeItem('rbac-user-id');
    if (!id) {
      setRoles([]);
      setPermissions(undefined);
      return;
    }

    setError('');
    try {
      const [roleResponse, permissionResponse] = await Promise.all([
        api.get<User['roles']>(`/users/${id}/roles`),
        api.get<UserPermissions>(`/users/${id}/permissions`),
      ]);
      setRoles(roleResponse.data);
      setPermissions(permissionResponse.data);
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  useEffect(() => {
    async function initialize() {
      setLoading(true);
      try {
        const [userResponse, moduleResponse] = await Promise.all([
          api.get<User[]>('/users'),
          api.get<Module[]>('/modules'),
        ]);
        setUsers(userResponse.data);
        setModules(moduleResponse.data);
        setSelectedModuleId(moduleResponse.data[0] ? String(moduleResponse.data[0].id) : '');
        const savedId = localStorage.getItem('rbac-user-id');
        const initial = savedId && userResponse.data.some((user) => String(user.id) === savedId)
          ? savedId
          : userResponse.data[0] ? String(userResponse.data[0].id) : '';
        await loadUser(initial);
      } catch (reason) {
        setError(errorMessage(reason));
      } finally {
        setLoading(false);
      }
    }
    void initialize();
  }, []);

  async function checkAccess() {
    const selectedModule = modules.find(
      (module) => String(module.id) === selectedModuleId,
    );
    if (!selectedId || !selectedModule) return;

    const path = `/protected/modules/${encodeURIComponent(selectedModule.name)}`;
    setRequesting(true);
    setResult(undefined);
    try {
      const response = await api.get(path);
      setResult({ status: response.status, body: response.data });
    } catch (reason) {
      if (axios.isAxiosError(reason)) {
        setResult({
          status: reason.response?.status ?? 'Network error',
          body: reason.response?.data ?? { message: reason.message },
        });
      } else {
        setResult({ status: 'Network error', body: { message: errorMessage(reason) } });
      }
    } finally {
      setRequesting(false);
    }
  }

  const selectedModule = modules.find(
    (module) => String(module.id) === selectedModuleId,
  );
  const accessible = new Set(permissions?.accessibleModules.map((name) => name.toLowerCase()) ?? []);
  const inaccessible = modules.filter((module) => !accessible.has(module.name.toLowerCase()));

  return (
    <>
      <h1 className="page-heading">Authorization tester</h1>
      <p className="page-subtitle">Choose a user and module; the tester sends a real request and the backend evaluates current database grants.</p>
      <div className="notice">
        Development-only identity simulation: the selected ID is sent as <code>x-user-id</code>.
        This header works only when the backend runs with <code>NODE_ENV=development</code>.
      </div>
      <PageState loading={loading} error={error} />
      <section className="card stack">
        <label>
          Simulated user
          <select value={selectedId} onChange={(event) => void loadUser(event.target.value)}>
            <option value="">Select a user</option>
            {users.map((user) => <option key={user.id} value={user.id}>{user.name} (#{user.id})</option>)}
          </select>
        </label>
        {selectedId && (
          <div className="detail-grid">
            <div>
              <h3>Assigned roles</h3>
              {roles.length ? roles.map((role) => <span className="pill" key={role.id}>{role.name}</span>) : <span className="muted">No roles</span>}
            </div>
            <div>
              <h3>Effective accessible modules</h3>
              {permissions?.accessibleModules.length
                ? permissions.accessibleModules.map((name) => <span className="pill" key={name}>{name}</span>)
                : <span className="muted">No granted modules</span>}
            </div>
            <div>
              <h3>Inaccessible modules</h3>
              {inaccessible.length
                ? inaccessible.map((module) => <span className="pill gray" key={module.id}>{module.name}</span>)
                : <span className="muted">None</span>}
            </div>
            <div>
              <h3>Effective module count</h3>
              <strong>{permissions?.totalModules ?? 0}</strong>
            </div>
          </div>
        )}
      </section>
      <section className="card" style={{ marginTop: 16 }}>
        <h2 className="section-title">Test module access</h2>
        <div className="form-row">
          <label>
            Module
            <select
              value={selectedModuleId}
              onChange={(event) => {
                setSelectedModuleId(event.target.value);
                setResult(undefined);
              }}
            >
              <option value="">Select a module</option>
              {modules.map((module) => (
                <option key={module.id} value={module.id}>{module.name}</option>
              ))}
            </select>
          </label>
          <button
            disabled={!selectedId || !selectedModule || requesting}
            onClick={() => void checkAccess()}
          >
            {requesting ? 'Checking…' : 'Check access'}
          </button>
        </div>
        {selectedModule && (
          <p className="muted">
            Request: GET /protected/modules/{encodeURIComponent(selectedModule.name)}
          </p>
        )}
        {result && (
          <div className="result">
            <strong>HTTP {result.status}</strong>
            <pre>{JSON.stringify(result.body, null, 2)}</pre>
          </div>
        )}
      </section>
    </>
  );
}
