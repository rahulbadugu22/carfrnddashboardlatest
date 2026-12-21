import React, { useEffect, useState } from 'react';
import { PhoneCall, RefreshCw } from 'lucide-react';
import { api } from '../api';

export default function CallLogsPage() {
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState('');

  const loadLogs = async () => {
    try {
      const res = await api.getCallLogs();
      setLogs(res.logs || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  return (
    <div>
      <div className="card-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Call History (Exotel)</h1>
          <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: 13.5 }}>
            Calls made by customers and gate security through Exotel.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadLogs}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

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
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: '#64748B' }}>
                    No calls made yet.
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
                    <td><span className="badge badge-success">{l.status}</span></td>
                    <td style={{ fontSize: 12, color: '#64748B' }}>{l.created_at}</td>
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
