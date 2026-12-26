import React, { useEffect, useMemo, useState } from 'react';
import { Flame, PhoneCall, Plus, Save, Shield, Trash2 } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export function toTelHref(phone) {
  const raw = String(phone || '').trim();
  if (!raw || raw === '-' || raw === '—') return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (/^[6-9]\d{9}$/.test(digits)) return `tel:+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `tel:+${digits}`;
  return `tel:${raw.startsWith('+') ? `+${digits}` : digits}`;
}

export default function SecurityEmergencyStationsPanel({
  users: externalUsers = null,
  onUsersUpdated = null,
  title = 'Nearby Police & Fire Stations (By Security Person)',
  subtitle = 'Select a security person or staff account and add the nearby police & fire station numbers they can call directly.',
}) {
  const { user: currentUser, refreshUser } = useAuth();
  const [internalUsers, setInternalUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [stations, setStations] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const usersList = externalUsers ?? internalUsers;

  const sortedUsers = useMemo(() => {
    return [...(usersList || [])].sort((a, b) => {
      const aSec = a.role_key === 'security' ? 0 : 1;
      const bSec = b.role_key === 'security' ? 0 : 1;
      if (aSec !== bSec) return aSec - bSec;
      return String(a.full_name || '').localeCompare(String(b.full_name || ''));
    });
  }, [usersList]);

  useEffect(() => {
    if (externalUsers !== null) return;
    let active = true;
    setLoadingUsers(true);
    api
      .getUsers()
      .then((res) => {
        if (active) setInternalUsers(res.users || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });
    return () => {
      active = false;
    };
  }, [externalUsers]);

  useEffect(() => {
    if (!sortedUsers.length) return;
    const stillExists = sortedUsers.some((u) => String(u.id) === String(selectedUserId));
    if (!selectedUserId || !stillExists) {
      const firstSecurity = sortedUsers.find((u) => u.role_key === 'security') || sortedUsers[0];
      setSelectedUserId(String(firstSecurity.id));
    }
  }, [sortedUsers, selectedUserId]);

  const selectedUser = useMemo(
    () => sortedUsers.find((u) => String(u.id) === String(selectedUserId)) || null,
    [sortedUsers, selectedUserId]
  );

  useEffect(() => {
    setError('');
    setMessage('');
    if (!selectedUser) {
      setStations([]);
      return;
    }
    const existing = Array.isArray(selectedUser.emergency_stations)
      ? selectedUser.emergency_stations
      : [];
    setStations(
      existing.map((s) => ({
        type: s.type === 'fire' ? 'fire' : 'police',
        station_name: s.station_name || '',
        phone: s.phone || '',
      }))
    );
  }, [selectedUser]);

  const handleAddStation = (type) => {
    setError('');
    setMessage('');
    setStations((prev) => [...prev, { type, station_name: '', phone: '' }]);
  };

  const handleChangeStation = (index, field, value) => {
    setStations((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveStation = (index) => {
    setStations((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const res = await api.updateUserEmergencyStations(selectedUser.id, stations);
      const updatedUser = res.user;
      if (externalUsers === null) {
        setInternalUsers((prev) =>
          prev.map((u) => (u.id === updatedUser.id ? updatedUser : u))
        );
      }
      if (onUsersUpdated) {
        await onUsersUpdated(updatedUser);
      }
      if (currentUser?.id === updatedUser.id) {
        await refreshUser();
      }
      setMessage(
        `Saved ${updatedUser.emergency_stations?.length || 0} nearby station number(s) for ${updatedUser.full_name} (@${updatedUser.username}).`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header" style={{ alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Shield size={18} color="#FF2B85" />
            {title}
          </h3>
          <div style={{ fontSize: 12.5, color: '#64748B', marginTop: 4 }}>{subtitle}</div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!selectedUser}
            onClick={() => handleAddStation('police')}
          >
            <Plus size={14} /> Add Police Station
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!selectedUser}
            onClick={() => handleAddStation('fire')}
          >
            <Plus size={14} /> Add Fire Station
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 12 }}>{error}</div>}
      {message && <div className="alert alert-success" style={{ marginBottom: 12 }}>{message}</div>}

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="field">
          <label htmlFor="security-person-select">Select Security Person / Staff</label>
          <select
            id="security-person-select"
            className="select"
            value={selectedUserId}
            disabled={loadingUsers || sortedUsers.length === 0}
            onChange={(e) => setSelectedUserId(e.target.value)}
          >
            {sortedUsers.length === 0 ? (
              <option value="">No team accounts available</option>
            ) : (
              sortedUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} (@{u.username}) — {u.role_name}
                  {u.apartment_name ? ` • ${u.apartment_name}` : ' • All Apartments'}
                </option>
              ))
            )}
          </select>
        </div>

        {selectedUser && stations.length === 0 && (
          <div
            style={{
              padding: '16px 14px',
              borderRadius: 12,
              background: '#F8FAFC',
              border: '1px dashed #CBD5E1',
              color: '#475569',
              fontSize: 13.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <span>
              No nearby Police or Fire station numbers set for <strong>{selectedUser.full_name}</strong> yet.
            </span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleAddStation('police')}
              >
                <Shield size={13} /> + Police Station
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleAddStation('fire')}
              >
                <Flame size={13} /> + Fire Station
              </button>
            </div>
          </div>
        )}

        {stations.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {stations.map((row, idx) => {
              const isFire = row.type === 'fire';
              return (
                <div
                  key={idx}
                  className={`emergency-station-row ${isFire ? 'is-fire' : ''}`}
                >
                  <div className="field">
                    <label>Station Type</label>
                    <select
                      className="select"
                      value={row.type}
                      onChange={(e) => handleChangeStation(idx, 'type', e.target.value)}
                    >
                      <option value="police">Police Station</option>
                      <option value="fire">Fire Station</option>
                    </select>
                  </div>

                  <div className="field">
                    <label>Station Name (Optional)</label>
                    <input
                      className="input"
                      value={row.station_name}
                      onChange={(e) => handleChangeStation(idx, 'station_name', e.target.value)}
                      placeholder={isFire ? 'e.g. Koramangala Fire Station' : 'e.g. HSR Layout Police Station'}
                    />
                  </div>

                  <div className="field">
                    <label>Phone Number *</label>
                    <input
                      className="input mono"
                      value={row.phone}
                      onChange={(e) => handleChangeStation(idx, 'phone', e.target.value)}
                      placeholder="e.g. 08022943456 or 100"
                      required
                    />
                  </div>

                  <div className="emergency-station-actions">
                    {toTelHref(row.phone) && (
                      <a
                        href={toTelHref(row.phone)}
                        className="btn btn-secondary btn-sm"
                        style={{ textDecoration: 'none', whiteSpace: 'nowrap' }}
                        title="Test direct dial"
                      >
                        <PhoneCall size={13} /> Dial
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleRemoveStation(idx)}
                      style={{ color: '#DC2626', whiteSpace: 'nowrap' }}
                      aria-label="Remove station"
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={!selectedUser || saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Station Numbers'}
          </button>
        </div>
      </form>
    </div>
  );
}
