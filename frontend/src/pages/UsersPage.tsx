import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api, errorMessage } from '../api';
import type { Role, User, UserPermissions } from '../api';
import { PageState } from '../components/PageState';

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [selected, setSelected] = useState<User>();
  const [permissions, setPermissions] = useState<UserPermissions>();
  const [createName, setCreateName] = useState('');
  const [createRoles, setCreateRoles] = useState<number[]>([]);
  const [addRoles, setAddRoles] = useState<number[]>([]);
  const [editName, setEditName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [userResponse, roleResponse] = await Promise.all([
        api.get<User[]>('/users'),
        api.get<Role[]>('/roles'),
      ]);
      setUsers(userResponse.data);
      setRoles(roleResponse.data);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function view(user: User) {
    setSelected(user);
    setEditName(user.name);
    setError('');
    try {
      const [roleResponse, permissionResponse] = await Promise.all([
        api.get<Role[]>(`/users/${user.id}/roles`),
        api.get<UserPermissions>(`/users/${user.id}/permissions`),
      ]);
      setSelected({ ...user, roles: roleResponse.data });
      setPermissions(permissionResponse.data);
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  async function createUser(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post('/users', { name: createName, roleIds: createRoles });
      setCreateName('');
      setCreateRoles([]);
      await load();
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setSaving(false);
    }
  }

  async function updateUser(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api.patch(`/users/${selected.id}`, { name: editName });
      await load();
      await view({ ...selected, name: editName });
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setSaving(false);
    }
  }

  async function deleteUser(user: User) {
    if (!window.confirm(`Delete ${user.name} and its role assignments?`)) return;
    try {
      await api.delete(`/users/${user.id}`);
      if (selected?.id === user.id) {
        setSelected(undefined);
        setPermissions(undefined);
      }
      await load();
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  async function assignRoles(event: FormEvent) {
    event.preventDefault();
    if (!selected || addRoles.length === 0) return;
    setSaving(true);
    try {
      await api.post(`/users/${selected.id}/roles`, { roleIds: addRoles });
      setAddRoles([]);
      await load();
      await view(selected);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setSaving(false);
    }
  }

  async function removeRole(roleId: number) {
    if (!selected) return;
    try {
      await api.delete(`/users/${selected.id}/roles/${roleId}`);
      await load();
      await view(selected);
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  return (
    <>
      <h1 className="page-heading">Users</h1>
      <p className="page-subtitle">Manage people, additive role assignments, and effective module access.</p>
      <PageState loading={loading} error={error} />
      <div className="grid two-column">
        <section className="card stack">
          <h2 className="section-title">Create user</h2>
          <form className="stack" onSubmit={createUser}>
            <label>
              Name
              <input value={createName} maxLength={50} required onChange={(event) => setCreateName(event.target.value)} />
            </label>
            <label>
              Initial roles (optional)
              <select
                multiple
                value={createRoles.map(String)}
                onChange={(event) => setCreateRoles(Array.from(event.target.selectedOptions, (option) => Number(option.value)))}
              >
                {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
            </label>
            <button disabled={saving}>Create user</button>
          </form>
          <hr />
          <h2 className="section-title">All users</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>User</th><th>Roles</th><th /></tr></thead>
              <tbody>
                {users.map((user) => (
                  <tr className="clickable" key={user.id} onClick={() => void view(user)}>
                    <td>{user.name}<span className="muted"> · #{user.id}</span></td>
                    <td>{user.roles.map((role) => role.name).join(', ') || '—'}</td>
                    <td><button className="danger icon-button" onClick={(event) => { event.stopPropagation(); void deleteUser(user); }}>Delete</button></td>
                  </tr>
                ))}
                {!users.length && !loading && <tr><td className="empty" colSpan={3}>No users yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card stack">
          <h2 className="section-title">User details</h2>
          {!selected && <p className="muted">Select a user from the list to inspect and update access.</p>}
          {selected && (
            <>
              <form className="form-row" onSubmit={updateUser}>
                <label>Name<input value={editName} maxLength={50} required onChange={(event) => setEditName(event.target.value)} /></label>
                <button disabled={saving}>Save</button>
              </form>
              <div>
                <h3>Assigned roles</h3>
                {selected.roles.length
                  ? selected.roles.map((role) => (
                    <span className="pill" key={role.id}>
                      {role.name}
                      <button className="secondary icon-button" aria-label={`Remove ${role.name}`} onClick={() => void removeRole(role.id)}>×</button>
                    </span>
                  ))
                  : <p className="muted">No roles assigned.</p>}
              </div>
              <form className="stack" onSubmit={assignRoles}>
                <label>
                  Add roles (existing roles are kept)
                  <select
                    multiple
                    value={addRoles.map(String)}
                    onChange={(event) => setAddRoles(Array.from(event.target.selectedOptions, (option) => Number(option.value)))}
                  >
                    {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                  </select>
                </label>
                <button disabled={saving || !addRoles.length}>Assign selected roles</button>
              </form>
              <div>
                <h3>Effective accessible modules</h3>
                <p className="muted">{permissions?.totalModules ?? 0} distinct module(s), unioned across all roles.</p>
                {permissions?.accessibleModules.map((moduleName) => <span className="pill" key={moduleName}>{moduleName}</span>)}
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
