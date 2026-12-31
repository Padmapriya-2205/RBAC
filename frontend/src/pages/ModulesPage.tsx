import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorMessage } from '../api';
import type { Module, Role } from '../api';
import { PageState } from '../components/PageState';

export function ModulesPage() {
  const [modules, setModules] = useState<Module[]>([]);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<Module>();
  const [editName, setEditName] = useState('');
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<Module[]>('/modules');
      setModules(data);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post('/modules', { name });
      setName('');
      await load();
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  async function inspect(module: Module) {
    setEditing(module);
    setEditName(module.name);
    try {
      const { data } = await api.get<Module>(`/modules/${module.id}`);
      setRoles(data.roles ?? []);
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  async function update(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    try {
      await api.patch(`/modules/${editing.id}`, { name: editName });
      await load();
      await inspect({ ...editing, name: editName });
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  async function remove(module: Module) {
    if (!window.confirm(`Delete module "${module.name}" and its role grants?`)) return;
    try {
      await api.delete(`/modules/${module.id}`);
      if (editing?.id === module.id) setEditing(undefined);
      await load();
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  return (
    <>
      <h1 className="page-heading">Modules</h1>
      <p className="page-subtitle">Modules are dynamic resources. Creating one never grants access automatically.</p>
      <PageState loading={loading} error={error} />
      <section className="card stack">
        <h2 className="section-title">Add module</h2>
        <form className="form-row" onSubmit={create}>
          <label>Module name<input value={name} maxLength={50} required onChange={(event) => setName(event.target.value)} /></label>
          <button>Create module</button>
        </form>
      </section>
      <section className="card stack" style={{ marginTop: 16 }}>
        <h2 className="section-title">Available modules</h2>
        <p className="muted">New modules appear automatically in the permissions matrix.</p>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Module</th><th>Roles with access</th><th>Actions</th></tr></thead>
            <tbody>
              {modules.map((module) => (
                <tr key={module.id}>
                  <td>{module.name}</td>
                  <td>{module.roles?.map((role) => role.name).join(', ') || 'No role grants'}</td>
                  <td className="row">
                    <button className="secondary icon-button" onClick={() => void inspect(module)}>Edit</button>
                    <button className="danger icon-button" onClick={() => void remove(module)}>Delete</button>
                  </td>
                </tr>
              ))}
              {!modules.length && !loading && <tr><td className="empty" colSpan={3}>No modules yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      {editing && (
        <section className="card stack" style={{ marginTop: 16 }}>
          <div className="row between"><h2 className="section-title">Edit {editing.name}</h2><button className="secondary" onClick={() => setEditing(undefined)}>Close</button></div>
          <form className="form-row" onSubmit={update}>
            <label>Module name<input value={editName} maxLength={50} required onChange={(event) => setEditName(event.target.value)} /></label>
            <button>Save</button>
          </form>
          <p>
            Current access:{' '}
            {roles.length
              ? roles.map((role) => <span className="pill" key={role.id}>{role.name}</span>)
              : 'No roles'}
          </p>
          <p className="muted">Renaming preserves grants because permissions reference the module ID.</p>
        </section>
      )}
    </>
  );
}
