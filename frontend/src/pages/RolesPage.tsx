import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorMessage } from '../api';
import type { Module, Role } from '../api';
import { PageState } from '../components/PageState';

export function RolesPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [selected, setSelected] = useState<Role>();
  const [name, setName] = useState('');
  const [editName, setEditName] = useState('');
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<Role[]>('/roles');
      setRoles(data);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function inspect(role: Role) {
    setSelected(role);
    setEditName(role.name);
    try {
      const { data } = await api.get<Module[]>(`/roles/${role.id}/modules`);
      setModules(data);
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  async function create(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await api.post('/roles', { name });
      setName('');
      await load();
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  async function update(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    try {
      await api.patch(`/roles/${selected.id}`, { name: editName });
      await load();
      await inspect({ ...selected, name: editName });
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  async function remove(role: Role) {
    if (!window.confirm(`Delete role "${role.name}"? Its assignments and permissions will be removed.`)) return;
    try {
      await api.delete(`/roles/${role.id}`);
      if (selected?.id === role.id) setSelected(undefined);
      await load();
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  return (
    <>
      <h1 className="page-heading">Roles</h1>
      <p className="page-subtitle">Roles group module grants; users may hold more than one role.</p>
      <PageState loading={loading} error={error} />
      <div className="grid two-column">
        <section className="card stack">
          <h2 className="section-title">Create role</h2>
          <form className="form-row" onSubmit={create}>
            <label>Role name<input value={name} maxLength={50} required onChange={(event) => setName(event.target.value)} /></label>
            <button>Create</button>
          </form>
          <h2 className="section-title">All roles</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Role</th><th>Accessible modules</th><th /></tr></thead>
              <tbody>
                {roles.map((role) => (
                  <tr className="clickable" key={role.id} onClick={() => void inspect(role)}>
                    <td>{role.name}</td>
                    <td>{role.modules?.map((module) => module.name).join(', ') || '—'}</td>
                    <td><button className="danger icon-button" onClick={(event) => { event.stopPropagation(); void remove(role); }}>Delete</button></td>
                  </tr>
                ))}
                {!roles.length && !loading && <tr><td className="empty" colSpan={3}>No roles yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card stack">
          <h2 className="section-title">Role details</h2>
          {!selected && <p className="muted">Select a role to view and rename it.</p>}
          {selected && (
            <>
              <form className="form-row" onSubmit={update}>
                <label>Name<input value={editName} maxLength={50} required onChange={(event) => setEditName(event.target.value)} /></label>
                <button>Save</button>
              </form>
              <div>
                <h3>Granted modules</h3>
                {modules.length
                  ? modules.map((module) => <span className="pill" key={module.id}>{module.name}</span>)
                  : <p className="muted">This role currently has no module grants.</p>}
                <p className="muted">Edit grants from the Permissions page.</p>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
