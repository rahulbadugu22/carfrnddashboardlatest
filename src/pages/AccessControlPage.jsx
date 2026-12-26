import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  KeyRound,
  Plus,
  Shield,
  ShieldCheck,
  UserCog,
  UserPlus,
  X,
} from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import SecurityEmergencyStationsPanel from '../components/SecurityEmergencyStationsPanel';

export default function AccessControlPage() {
  const { user: currentUser, hasPermission, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('users');

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    username: '',
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role_id: '',
    apartment_id: '',
  });

  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role_id: '',
    apartment_id: '',
    is_active: true,
  });
  const [userOverrides, setUserOverrides] = useState({});

  const [pwdTarget, setPwdTarget] = useState(null);
  const [newUserPassword, setNewUserPassword] = useState('');

  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleForm, setRoleForm] = useState({
    name: '',
    key: '',
    description: '',
    scope_type: 'apartment',
    permissions: [],
  });

  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [rolePermDraft, setRolePermDraft] = useState([]);

  const canManageUsers = hasPermission('users.manage');
  const canChangePasswords = hasPermission('users.change_password');
  const canManageRoles = hasPermission('roles.manage');
  const canViewAudit = hasPermission('audit.view');

  const loadAll = async () => {
    try {
      const [usersRes, rolesRes, permsRes, aptRes, auditRes] = await Promise.all([
        api.getUsers(),
        api.getRoles(),
        api.getPermissions(),
        api.getApartments(),
        canViewAudit ? api.getAuditLogs() : Promise.resolve({ logs: [] }),
      ]);
      setUsers(usersRes.users || []);
      setRoles(rolesRes.roles || []);
      setPermissions(permsRes.permissions || []);
      setApartments(aptRes.apartments || []);
      setAuditLogs(auditRes.logs || []);

      if (!selectedRoleId && rolesRes.roles?.length) {
        const first = rolesRes.roles[0];
        setSelectedRoleId(first.id);
        setRolePermDraft(first.permissions || []);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const groupedPermissions = useMemo(() => {
    const groups = {};
    for (const p of permissions) {
      if (!groups[p.category]) groups[p.category] = [];
      groups[p.category].push(p);
    }
    return groups;
  }, [permissions]);

  const selectedRoleForEdit = useMemo(
    () => roles.find((r) => r.id === Number(editForm.role_id)),
    [roles, editForm.role_id]
  );

  const selectedRoleInMatrix = useMemo(
    () => roles.find((r) => r.id === Number(selectedRoleId)),
    [roles, selectedRoleId]
  );

  const openCreateUser = () => {
    const defaultRole = roles.find((r) => r.key === 'security') || roles[0];
    setCreateForm({
      username: '',
      full_name: '',
      email: '',
      phone: '',
      password: '',
      role_id: defaultRole?.id || '',
      apartment_id: apartments[0]?.id || '',
    });
    setCreateOpen(true);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const roleObj = roles.find((r) => r.id === Number(createForm.role_id));
      await api.createUser({
        ...createForm,
        role_id: Number(createForm.role_id),
        apartment_id: roleObj?.scope_type === 'global' ? null : Number(createForm.apartment_id),
      });
      setCreateOpen(false);
      setMessage(`Account for "@${createForm.username}" has been created.`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const openEditUser = (u) => {
    setEditingUser(u);
    setEditForm({
      full_name: u.full_name,
      email: u.email || '',
      phone: u.phone || '',
      role_id: u.role_id,
      apartment_id: u.apartment_id || apartments[0]?.id || '',
      is_active: u.is_active,
    });
    const ovMap = {};
    for (const ov of u.overrides || []) {
      ovMap[ov.permission_key] = ov.effect;
    }
    setUserOverrides(ovMap);
  };

  const setOverrideState = (permKey, mode) => {
    setUserOverrides((prev) => {
      const next = { ...prev };
      if (mode === 'default') {
        delete next[permKey];
      } else {
        next[permKey] = mode;
      }
      return next;
    });
  };

  const handleSaveUserEdit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const roleObj = roles.find((r) => r.id === Number(editForm.role_id));
      const overridesArr = Object.entries(userOverrides).map(([permission_key, effect]) => ({
        permission_key,
        effect,
      }));
      await api.updateUser(editingUser.id, {
        full_name: editForm.full_name,
        email: editForm.email || null,
        phone: editForm.phone,
        role_id: Number(editForm.role_id),
        apartment_id: roleObj?.scope_type === 'global' ? null : Number(editForm.apartment_id),
        is_active: editForm.is_active,
        overrides: overridesArr,
      });
      setMessage(`Saved dashboard & access changes for "@${editingUser.username}".`);
      if (editingUser.id === currentUser.id) {
        await refreshUser();
      }
      setEditingUser(null);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await api.adminChangeUserPassword(pwdTarget.id, newUserPassword);
      setMessage(res.message);
      setPwdTarget(null);
      setNewUserPassword('');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSelectRoleInMatrix = (roleId) => {
    setSelectedRoleId(roleId);
    const r = roles.find((x) => x.id === Number(roleId));
    setRolePermDraft(r?.permissions || []);
  };

  const toggleRoleDraftPerm = (permKey) => {
    setRolePermDraft((prev) =>
      prev.includes(permKey) ? prev.filter((k) => k !== permKey) : [...prev, permKey]
    );
  };

  const handleSaveRolePermissions = async () => {
    if (!selectedRoleInMatrix) return;
    setError('');
    setMessage('');
    try {
      await api.updateRolePermissions(selectedRoleInMatrix.id, {
        permissions: rolePermDraft,
      });
      setMessage(`Updated access rules for "${selectedRoleInMatrix.name}".`);
      await refreshUser();
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateRole = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await api.createRole(roleForm);
      setRoleModalOpen(false);
      setRoleForm({ name: '', key: '', description: '', scope_type: 'apartment', permissions: [] });
      setMessage(`New role "${res.role.name}" created.`);
      await loadAll();
      setSelectedRoleId(res.role.id);
      setRolePermDraft(res.role.permissions || []);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="card-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
            {canManageUsers ? 'Team, Dashboards & Access Control' : 'Security Team'}
          </h1>
          <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: 13.5 }}>
            {canManageUsers
              ? 'Add team members, choose which dashboards they can open, turn permissions on/off, and reset any password.'
              : `Security officers assigned to ${currentUser?.apartment_name || 'your apartment'}.`}
          </p>
        </div>
        {canManageUsers && (
          <button type="button" className="btn btn-primary" onClick={openCreateUser}>
            <UserPlus size={16} /> Add Team Member
          </button>
        )}
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}
      {message && <div className="alert alert-success" style={{ marginBottom: 16 }}>{message}</div>}

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          Team Accounts ({users.length})
        </button>
        {canManageUsers && (
          <button
            type="button"
            className={`tab-btn ${activeTab === 'stations' ? 'active' : ''}`}
            onClick={() => setActiveTab('stations')}
          >
            Police & Fire Stations
          </button>
        )}
        {canManageRoles && (
          <button
            type="button"
            className={`tab-btn ${activeTab === 'roles' ? 'active' : ''}`}
            onClick={() => setActiveTab('roles')}
          >
            Role Templates ({roles.length})
          </button>
        )}
        {canViewAudit && (
          <button
            type="button"
            className={`tab-btn ${activeTab === 'audit' ? 'active' : ''}`}
            onClick={() => setActiveTab('audit')}
          >
            Activity Log ({auditLogs.length})
          </button>
        )}
      </div>

      {activeTab === 'users' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name & Login</th>
                  <th>Role</th>
                  <th>Apartment</th>
                  <th>Phone</th>
                  <th>Dashboards Allowed</th>
                  <th>Status</th>
                  {(canManageUsers || canChangePasswords) && <th>Manage</th>}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const dashboards = (u.permissions || []).filter((p) => p.startsWith('dashboard.'));
                  return (
                    <tr key={u.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{u.full_name}</div>
                        <div className="mono" style={{ fontSize: 12, color: '#64748B' }}>
                          @{u.username} {u.email ? `• ${u.email}` : ''}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${u.is_super_admin ? 'badge-dark' : 'badge-info'}`}>
                          {u.role_name}
                        </span>
                      </td>
                      <td>
                        {u.is_super_admin ? (
                          <span style={{ fontSize: 12.5, color: '#475569', fontWeight: 700 }}>All Apartments</span>
                        ) : (
                          u.apartment_name || <span style={{ color: '#DC2626' }}>Not Assigned</span>
                        )}
                      </td>
                      <td className="mono">{u.phone || '—'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {dashboards.map((d) => (
                            <span key={d} className="badge badge-neutral" style={{ fontSize: 11, textTransform: 'capitalize' }}>
                              {d.replace('dashboard.', '').replace('_', ' ')}
                            </span>
                          ))}
                          {u.overrides?.length > 0 && (
                            <span className="badge badge-warning" style={{ fontSize: 11 }}>
                              {u.overrides.length} custom rule(s)
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>
                          {u.is_active ? 'Active' : 'Blocked'}
                        </span>
                      </td>
                      {(canManageUsers || canChangePasswords) && (
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            {canManageUsers && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openEditUser(u)}
                              >
                                <UserCog size={13} /> Edit Access
                              </button>
                            )}
                            {canChangePasswords && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  setPwdTarget(u);
                                  setNewUserPassword('');
                                }}
                              >
                                <KeyRound size={13} /> Reset Password
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'stations' && canManageUsers && (
        <SecurityEmergencyStationsPanel
          users={users}
          onUsersUpdated={() => loadAll()}
        />
      )}

      {activeTab === 'roles' && canManageRoles && (
        <div className="grid-2" style={{ gridTemplateColumns: '320px 1fr' }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Roles</h3>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setRoleModalOpen(true)}>
                <Plus size={14} /> New Role
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {roles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleSelectRoleInMatrix(r.id)}
                  style={{
                    textAlign: 'left',
                    padding: 13,
                    borderRadius: 12,
                    border: `1.5px solid ${Number(selectedRoleId) === r.id ? '#FF2B85' : '#E2E8F0'}`,
                    background: Number(selectedRoleId) === r.id ? '#FFF0F6' : '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 14 }}>{r.name}</strong>
                    <span className="badge badge-neutral">{r.user_count} people</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>
                    {r.scope_type === 'global' ? 'All Apartments' : 'Single Apartment'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            {selectedRoleInMatrix && (
              <>
                <div className="card-header">
                  <div>
                    <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ShieldCheck size={18} color="#FF2B85" />
                      What "{selectedRoleInMatrix.name}" Can Do
                    </h3>
                    <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 3 }}>
                      {selectedRoleInMatrix.description}
                    </div>
                  </div>
                  <button type="button" className="btn btn-primary" onClick={handleSaveRolePermissions}>
                    <Check size={15} /> Save Role Rules
                  </button>
                </div>

                {Object.entries(groupedPermissions).map(([category, perms]) => (
                  <div key={category} className="perm-group">
                    <div className="perm-group-title">{category}</div>
                    {perms.map((p) => {
                      const checked = rolePermDraft.includes(p.key);
                      const locked =
                        selectedRoleInMatrix.key === 'super_admin' &&
                        ['dashboard.super_admin', 'users.view', 'users.manage', 'users.change_password', 'roles.manage'].includes(
                          p.key
                        );
                      return (
                        <label key={p.key} className="perm-item" style={{ cursor: locked ? 'not-allowed' : 'pointer' }}>
                          <div>
                            <div style={{ fontWeight: 700 }}>{p.label}</div>
                            <div style={{ fontSize: 12, color: '#64748B' }}>{p.description}</div>
                          </div>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={locked}
                            onChange={() => toggleRoleDraftPerm(p.key)}
                            style={{ width: 18, height: 18, accentColor: '#FF2B85' }}
                          />
                        </label>
                      );
                    })}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'audit' && canViewAudit && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Who</th>
                  <th>Action</th>
                  <th>Item</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontSize: 12, color: '#64748B', whiteSpace: 'nowrap' }}>{log.created_at}</td>
                    <td className="mono" style={{ fontWeight: 600 }}>{log.actor_username}</td>
                    <td><span className="badge badge-info">{log.action}</span></td>
                    <td className="mono">{log.target_type}:{log.target_id}</td>
                    <td className="mono" style={{ fontSize: 11.5, color: '#475569' }}>
                      {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE USER MODAL */}
      {createOpen && (
        <div className="modal-backdrop" onClick={() => setCreateOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="card-title">Add New Team Member</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCreateOpen(false)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="form-grid">
              <div className="field">
                <label>Username</label>
                <input
                  className="input mono"
                  value={createForm.username}
                  onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })}
                  placeholder="Example: sec_prestige_2"
                  required
                />
              </div>
              <div className="field">
                <label>Full Name</label>
                <input
                  className="input"
                  value={createForm.full_name}
                  onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Email (Optional)</label>
                <input
                  type="email"
                  className="input"
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Mobile Number</label>
                <input
                  className="input mono"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  placeholder="10-digit mobile"
                />
              </div>
              <div className="field">
                <label>Role</label>
                <select
                  className="select"
                  value={createForm.role_id}
                  onChange={(e) => setCreateForm({ ...createForm, role_id: e.target.value })}
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              {roles.find((r) => r.id === Number(createForm.role_id))?.scope_type !== 'global' && (
                <div className="field">
                  <label>Assigned Apartment</label>
                  <select
                    className="select"
                    value={createForm.apartment_id}
                    onChange={(e) => setCreateForm({ ...createForm, apartment_id: e.target.value })}
                    required
                  >
                    {apartments.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="field field-full">
                <label>Login Password (at least 6 characters)</label>
                <input
                  type="password"
                  className="input"
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  required
                  minLength={6}
                />
              </div>
              <div className="field-full" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT USER ACCESS MODAL */}
      {editingUser && (
        <div className="modal-backdrop" onClick={() => setEditingUser(null)}>
          <div className="modal-card" style={{ maxWidth: 780 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <h3 className="card-title">Edit Access — {editingUser.full_name} (@{editingUser.username})</h3>
                <div style={{ fontSize: 12.5, color: '#64748B' }}>
                  Change their role, assigned apartment, dashboards, or allow/block individual actions.
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingUser(null)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleSaveUserEdit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-grid">
                <div className="field">
                  <label>Full Name</label>
                  <input
                    className="input"
                    value={editForm.full_name}
                    onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Mobile Number</label>
                  <input
                    className="input mono"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Role</label>
                  <select
                    className="select"
                    value={editForm.role_id}
                    onChange={(e) => setEditForm({ ...editForm, role_id: e.target.value })}
                  >
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
                {selectedRoleForEdit?.scope_type !== 'global' && (
                  <div className="field">
                    <label>Assigned Apartment</label>
                    <select
                      className="select"
                      value={editForm.apartment_id}
                      onChange={(e) => setEditForm({ ...editForm, apartment_id: e.target.value })}
                    >
                      {apartments.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="field field-full">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={editForm.is_active}
                      onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                      style={{ accentColor: '#FF2B85', width: 17, height: 17 }}
                    />
                    Account Enabled (Uncheck to block this person from signing in)
                  </label>
                </div>
              </div>

              <div>
                <h4 style={{ margin: '0 0 10px', fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Shield size={16} color="#FF2B85" /> Dashboards & Custom Permissions
                </h4>
                {Object.entries(groupedPermissions).map(([category, perms]) => (
                  <div key={category} className="perm-group">
                    <div className="perm-group-title">{category}</div>
                    {perms.map((p) => {
                      const roleHas = selectedRoleForEdit?.permissions?.includes(p.key);
                      const ov = userOverrides[p.key] || 'default';
                      const effective = ov === 'allow' ? true : ov === 'deny' ? false : roleHas;
                      return (
                        <div key={p.key} className="perm-item">
                          <div>
                            <div style={{ fontWeight: 700 }}>
                              {p.label}{' '}
                              <span
                                className={`badge ${effective ? 'badge-success' : 'badge-neutral'}`}
                                style={{ fontSize: 10.5, marginLeft: 4 }}
                              >
                                {effective ? 'Allowed' : 'Blocked'}
                              </span>
                            </div>
                            <div style={{ fontSize: 11.5, color: '#64748B' }}>
                              Role default: {roleHas ? 'Allowed' : 'Not included'}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${ov === 'default' ? 'btn-primary' : 'btn-secondary'}`}
                              onClick={() => setOverrideState(p.key, 'default')}
                            >
                              Default
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${ov === 'allow' ? 'btn-success' : 'btn-secondary'}`}
                              onClick={() => setOverrideState(p.key, 'allow')}
                            >
                              Allow
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${ov === 'deny' ? 'btn-danger' : 'btn-secondary'}`}
                              onClick={() => setOverrideState(p.key, 'deny')}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingUser(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Access Rules
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET USER PASSWORD MODAL */}
      {pwdTarget && (
        <div className="modal-backdrop" onClick={() => setPwdTarget(null)}>
          <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="card-title">Reset Password — @{pwdTarget.username}</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPwdTarget(null)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label>New Password (at least 6 characters)</label>
                <input
                  type="password"
                  className="input"
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              <button type="submit" className="btn btn-primary">
                <KeyRound size={15} /> Save New Password
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CREATE CUSTOM ROLE MODAL */}
      {roleModalOpen && (
        <div className="modal-backdrop" onClick={() => setRoleModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="card-title">Create New Role</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRoleModalOpen(false)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleCreateRole} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-grid">
                <div className="field">
                  <label>Role Name</label>
                  <input
                    className="input"
                    placeholder="Example: Gate Supervisor"
                    value={roleForm.name}
                    onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Short Key</label>
                  <input
                    className="input mono"
                    placeholder="Example: gate_supervisor"
                    value={roleForm.key}
                    onChange={(e) => setRoleForm({ ...roleForm, key: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label>Apartment Access</label>
                  <select
                    className="select"
                    value={roleForm.scope_type}
                    onChange={(e) => setRoleForm({ ...roleForm, scope_type: e.target.value })}
                  >
                    <option value="apartment">Only Assigned Apartment</option>
                    <option value="global">All Apartments</option>
                  </select>
                </div>
                <div className="field">
                  <label>Short Description</label>
                  <input
                    className="input"
                    value={roleForm.description}
                    onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="perm-group" style={{ maxHeight: 260, overflowY: 'auto' }}>
                <div className="perm-group-title">Pick What This Role Can Do</div>
                {permissions.map((p) => (
                  <label key={p.key} className="perm-item" style={{ cursor: 'pointer' }}>
                    <span><strong>{p.label}</strong></span>
                    <input
                      type="checkbox"
                      style={{ accentColor: '#FF2B85', width: 17, height: 17 }}
                      checked={roleForm.permissions.includes(p.key)}
                      onChange={() =>
                        setRoleForm((prev) => ({
                          ...prev,
                          permissions: prev.permissions.includes(p.key)
                            ? prev.permissions.filter((k) => k !== p.key)
                            : [...prev.permissions, p.key],
                        }))
                      }
                    />
                  </label>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setRoleModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
