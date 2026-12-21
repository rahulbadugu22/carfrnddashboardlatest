import React, { useEffect, useState } from 'react';
import { Flame, HeartPulse, RefreshCw, ShieldAlert } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function SosAlertsPage() {
  const { user, hasPermission } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [aptFilter, setAptFilter] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [sosRes, aptRes] = await Promise.all([
        api.getSosAlerts({ status: statusFilter, alert_type: typeFilter, apartment_id: aptFilter }),
        hasPermission('apartments.view') ? api.getApartments() : Promise.resolve({ apartments: [] }),
      ]);
      setAlerts(sosRes.alerts || []);
      setApartments(aptRes.apartments || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, typeFilter, aptFilter]);

  const handleStatusUpdate = async (id, nextStatus) => {
    setError('');
    try {
      await api.updateSosStatus(id, nextStatus);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const renderType = (type) => {
    if (type === 'medical') {
      return (
        <span className="badge badge-danger">
          <HeartPulse size={12} /> Medical
        </span>
      );
    }
    if (type === 'fire') {
      return (
        <span className="badge badge-warning">
          <Flame size={12} /> Fire
        </span>
      );
    }
    return (
      <span className="badge badge-dark">
        <ShieldAlert size={12} /> Police
      </span>
    );
  };

  const renderStatus = (status) => {
    if (status === 'New') return <span className="badge badge-danger">New</span>;
    if (status === 'Acknowledged') return <span className="badge badge-warning">Acknowledged</span>;
    return <span className="badge badge-success">Resolved</span>;
  };

  return (
    <div>
      <div className="card-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Emergency SOS Alerts</h1>
          <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: 13.5 }}>
            {user?.is_super_admin
              ? 'All emergency alerts across every apartment.'
              : `Emergency alerts for ${user?.apartment_name || 'your apartment'}.`}
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadData}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="card" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select className="select" style={{ width: 180 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="New">New</option>
            <option value="Acknowledged">Acknowledged</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select className="select" style={{ width: 180 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All Types</option>
            <option value="medical">Medical Emergency</option>
            <option value="fire">Fire Emergency</option>
            <option value="police">Police Assistance</option>
          </select>

          {user?.is_super_admin && (
            <select className="select" style={{ width: 220 }} value={aptFilter} onChange={(e) => setAptFilter(e.target.value)}>
              <option value="">All Apartments</option>
              {apartments.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Alert ID</th>
                <th>Type</th>
                <th>Apartment & Flat</th>
                <th>Owner & Contacts</th>
                <th>Vehicle & Sticker</th>
                <th>Reported By</th>
                <th>Status</th>
                <th>Change Status</th>
              </tr>
            </thead>
            <tbody>
              {alerts.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: '#64748B' }}>
                    No emergency alerts found.
                  </td>
                </tr>
              ) : (
                alerts.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="mono" style={{ fontWeight: 700 }}>{a.alert_code}</div>
                      <div style={{ fontSize: 11.5, color: '#64748B' }}>{a.created_at}</div>
                    </td>
                    <td>{renderType(a.alert_type)}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{a.apartment_name}</div>
                      <div style={{ fontSize: 12, color: '#64748B' }}>Block {a.block} — Flat {a.flat_number}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{a.customer_name}</div>
                      <div className="mono" style={{ fontSize: 12, color: '#475569' }}>Phone: {a.customer_phone}</div>
                      <div className="mono" style={{ fontSize: 12, color: '#64748B' }}>Emergency: {a.emergency_contact}</div>
                    </td>
                    <td>
                      <span className="plate-pill">{a.vehicle_reg_number}</span>
                      <div style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>
                        #{a.sticker_id} • {a.vehicle_make} {a.vehicle_model}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{a.triggered_by_name}</div>
                      {a.notes && <div style={{ fontSize: 12, color: '#475569', maxWidth: 200 }}>{a.notes}</div>}
                    </td>
                    <td>{renderStatus(a.status)}</td>
                    <td>
                      {hasPermission('sos.manage_status') ? (
                        <select
                          className="select"
                          style={{ width: 145, padding: '6px 8px', fontSize: 12.5 }}
                          value={a.status}
                          onChange={(e) => handleStatusUpdate(a.id, e.target.value)}
                        >
                          <option value="New">New</option>
                          <option value="Acknowledged">Acknowledged</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      ) : (
                        <span style={{ fontSize: 12, color: '#94A3B8' }}>View Only</span>
                      )}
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
