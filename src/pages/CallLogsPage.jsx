import React, { useEffect, useRef, useState } from 'react';
import { Clock, PhoneCall, RefreshCw, X } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

function formatIndianDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(date);
  const map = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }
  const period = String(map.dayPeriod || '').toUpperCase();
  return `${map.day} ${map.month} ${map.year}, ${map.hour}:${map.minute} ${period} (IST)`;
}

function formatCallDuration(seconds) {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds))) {
    return '—';
  }
  const total = Math.max(0, Math.round(Number(seconds)));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

function renderCallStatusBadge(status) {
  const s = String(status || '').toLowerCase();
  const label = s ? s.replace(/-/g, ' ') : 'unknown';
  if (s === 'completed') {
    return <span className="badge badge-success" style={{ textTransform: 'capitalize' }}>{label}</span>;
  }
  if (['in-progress', 'queued', 'ringing', 'initiated'].includes(s)) {
    return <span className="badge badge-warning" style={{ textTransform: 'capitalize' }}>{label}</span>;
  }
  if (['no-answer', 'busy', 'failed', 'canceled'].includes(s)) {
    return <span className="badge badge-danger" style={{ textTransform: 'capitalize' }}>{label}</span>;
  }
  return <span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>{label}</span>;
}

export default function CallLogsPage() {
  const { user, hasPermission } = useAuth();
  const [logs, setLogs] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [apartmentFilter, setApartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const didInitialSyncRef = useRef(false);

  const loadApartments = async () => {
    if (!user?.is_super_admin || !hasPermission('apartments.view')) return;
    try {
      const res = await api.getApartments();
      setApartments(res.apartments || []);
    } catch {
      // ignore if user lacks apartment list access
    }
  };

  const loadLogs = async (syncLive = false) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.getCallLogs({
        apartment_id: apartmentFilter,
        status: statusFilter,
        from_date: fromDate,
        to_date: toDate,
        ...(syncLive ? { sync: 'true' } : {}),
      });
      setLogs(res.logs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApartments();
  }, []);

  useEffect(() => {
    const shouldSync = !didInitialSyncRef.current;
    didInitialSyncRef.current = true;
    loadLogs(shouldSync);
  }, [apartmentFilter, statusFilter, fromDate, toDate]);

  const hasActiveFilters = Boolean(apartmentFilter || statusFilter || fromDate || toDate);

  const clearFilters = () => {
    setApartmentFilter('');
    setStatusFilter('');
    setFromDate('');
    setToDate('');
  };

  return (
    <div>
      <div className="card-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Call History (Exotel)</h1>
          <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: 13.5 }}>
            Calls made through Exotel (latest calls first).
          </p>
        </div>
        <button type="button" className="btn btn-secondary" disabled={loading} onClick={() => loadLogs(true)}>
          <RefreshCw size={15} className={loading ? 'spin' : ''} /> {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="card" style={{ marginBottom: 18 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
            gap: 12,
            alignItems: 'end',
          }}
        >
          {user?.is_super_admin && (
            <div className="field">
              <label htmlFor="call-filter-apartment">Apartment</label>
              <select
                id="call-filter-apartment"
                className="select"
                value={apartmentFilter}
                onChange={(e) => setApartmentFilter(e.target.value)}
              >
                <option value="">All Apartments</option>
                {apartments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="field">
            <label htmlFor="call-filter-status">Call Status</label>
            <select
              id="call-filter-status"
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="in-progress">In Progress</option>
              <option value="no-answer">No Answer</option>
              <option value="busy">Busy</option>
              <option value="failed">Failed</option>
              <option value="queued">Queued</option>
              <option value="initiated">Initiated</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="call-filter-from">From Date</label>
            <input
              id="call-filter-from"
              type="date"
              className="input"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="call-filter-to">To Date</label>
            <input
              id="call-filter-to"
              type="date"
              className="input"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>

          {hasActiveFilters && (
            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                <X size={14} /> Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Call ID</th>
                <th>Sticker</th>
                <th>Apartment</th>
                <th>Who Called</th>
                <th>Who Was Called</th>
                <th>Status</th>
                <th>Duration</th>
                <th>Date & Time (IST)</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: '#64748B' }}>
                    {hasActiveFilters ? 'No calls match the selected filters.' : 'No calls made yet.'}
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id}>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <PhoneCall size={13} color="#10B981" /> {l.call_sid}
                      </span>
                    </td>
                    <td className="mono" style={{ fontWeight: 700, color: '#FF2B85' }}>#{l.sticker_id}</td>
                    <td>{l.apartment_name || '—'}</td>
                    <td>
                      <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                        {l.caller_user_name || l.caller_role}
                      </div>
                      <div className="mono" style={{ fontSize: 12, color: '#64748B' }}>{l.caller_phone}</div>
                    </td>
                    <td>
                      <div style={{ textTransform: 'capitalize', fontWeight: 600 }}>{l.callee_type.replace('_', ' ')}</div>
                      <div className="mono" style={{ fontSize: 12, color: '#64748B' }}>{l.callee_phone}</div>
                    </td>
                    <td>{renderCallStatusBadge(l.status)}</td>
                    <td className="mono" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Clock size={12} color="#64748B" />
                        {formatCallDuration(l.duration_seconds)}
                      </span>
                    </td>
                    <td style={{ fontSize: 12.5, color: '#475569', whiteSpace: 'nowrap' }}>
                      {formatIndianDateTime(l.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
