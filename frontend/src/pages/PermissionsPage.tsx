import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api';
import type { Module, Permission, Role } from '../api';
import { PageState } from '../components/PageState';

export function PermissionsPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [changing, setChanging] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [roleResponse, moduleResponse, permissionResponse] = await Promise.all([
        api.get<Role[]>('/roles'),
        api.get<Module[]>('/modules'),
        api.get<Permission[]>('/permissions'),
      ]);
      setRoles(roleResponse.data);
      setModules(moduleResponse.data);
      setPermissions(permissionResponse.data);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function hasGrant(roleId: number, moduleId: number) {
    return permissions.some((permission) => permission.roleId === roleId && permission.moduleId === moduleId);
  }

  async function toggle(roleId: number, moduleId: number) {
    const key = `${roleId}:${moduleId}`;
    setChanging(key);
    setError('');
    try {
      if (hasGrant(roleId, moduleId)) {
        await api.delete(`/roles/${roleId}/permissions/${moduleId}`);
      } else {
        await api.post(`/roles/${roleId}/permissions`, { moduleIds: [moduleId] });
      }
      const { data } = await api.get<Permission[]>('/permissions');
      setPermissions(data);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setChanging('');
    }
  }

  return (
    <>
      <h1 className="page-heading">Permissions</h1>
      <p className="page-subtitle">Each cell is one role-module mapping. Toggle grants are persisted by the API.</p>
      <PageState loading={loading} error={error} />
      {!loading && (
        <section className="card">
          <div className="table-wrap">
            <table className="permission-table">
              <thead>
                <tr>
                  <th>Role</th>
                  {modules.map((module) => <th className="permission-cell" key={module.id}>{module.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr key={role.id}>
                    <td><strong>{role.name}</strong></td>
                    {modules.map((module) => {
                      const granted = hasGrant(role.id, module.id);
                      const key = `${role.id}:${module.id}`;
                      return (
                        <td className="permission-cell" key={module.id}>
                          <button
                            className={granted ? 'permission-toggle' : 'permission-toggle off'}
                            aria-label={`${granted ? 'Revoke' : 'Grant'} ${module.name} for ${role.name}`}
                            disabled={changing === key}
                            onClick={() => void toggle(role.id, module.id)}
                          >
                            {changing === key ? '…' : granted ? '✓' : '—'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
                {(!roles.length || !modules.length) && (
                  <tr><td className="empty" colSpan={Math.max(1, modules.length + 1)}>Create at least one role and module to manage grants.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
