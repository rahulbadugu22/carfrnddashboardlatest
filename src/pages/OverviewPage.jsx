import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Car, IndianRupee, Layers, PhoneCall, QrCode, ShieldAlert, ShoppingBag, Users } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function OverviewPage() {
  const { user, hasPermission } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recentSos, setRecentSos] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getSummary(),
      hasPermission('sos.view') ? api.getSosAlerts() : Promise.resolve({ alerts: [] }),
    ])
      .then(([sumRes, sosRes]) => {
        if (!active) return;
        setSummary(sumRes.summary);
        setRecentSos((sosRes.alerts || []).slice(0, 6));
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, [hasPermission]);

  const statusBadge = (status) => {
    if (status === 'New') return <span className="badge badge-danger">New</span>;
    if (status === 'Acknowledged') return <span className="badge badge-warning">Acknowledged</span>;
    return <span className="badge badge-success">Resolved</span>;
  };

  return (
    <div>
      <div className="card-header" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 25, fontWeight: 800 }}>
            {user?.is_super_admin ? 'Super Admin Overview' : `${user?.apartment_name || 'Apartment'} Overview`}
          </h1>
          <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: 14 }}>
            {user?.is_super_admin
              ? 'Manage all apartments, QR stickers, team access, passwords, and emergency SOS alerts in one place.'
              : `Viewing live data for ${user?.apartment_name || 'your assigned apartment'} only.`}
          </p>
        </div>
        {hasPermission('qr.generate') && (
          <Link to="/qr-stickers" className="btn btn-primary" style={{ textDecoration: 'none' }}>
            <QrCode size={16} /> Create & Manage QRs
          </Link>
        )}
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      {summary && (
        <div className="kpi-grid">
          {summary.scope === 'global' && (
            <div className="kpi-card">
              <div className="kpi-icon-row">
                <div className="kpi-label">Apartments</div>
                <div className="kpi-icon" style={{ background: '#FFF0F6', color: '#FF2B85' }}>
                  <Building2 size={18} />
                </div>
              </div>
              <div className="kpi-value">{summary.apartments_count}</div>
              <div style={{ fontSize: 12.5, color: '#64748B' }}>Active communities</div>
            </div>
          )}

          <div className="kpi-card">
            <div className="kpi-icon-row">
              <div className="kpi-label">Total QR Stickers</div>
              <div className="kpi-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>
                <QrCode size={18} />
              </div>
            </div>
            <div className="kpi-value" style={{ color: '#059669' }}>
              {summary.scope === 'global' ? (summary.total_qrs ?? summary.active_qrs) : summary.active_qrs}
            </div>
            <div style={{ fontSize: 12.5, color: '#64748B' }}>
              {summary.scope === 'global'
                ? `${summary.active_qrs} active / linked • ${summary.pending_qrs} generated / unassigned • ${summary.deactivated_qrs} blocked`
                : `${summary.deactivated_qrs} blocked / disabled`}
            </div>
          </div>

          {summary.scope === 'global' && (
            <div className="kpi-card">
              <div className="kpi-icon-row">
                <div className="kpi-label">Realized Revenue</div>
                <div className="kpi-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
                  <IndianRupee size={18} />
                </div>
              </div>
              <div className="kpi-value" style={{ color: '#059669' }}>
                ₹{Number(summary.total_revenue || 0).toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: 12.5, color: '#64748B' }}>
                Activated: ₹{Number(summary.activated_stickers_revenue || 0).toLocaleString('en-IN')} • Web: ₹{Number(summary.website_orders_revenue || 0).toLocaleString('en-IN')}
              </div>
            </div>
          )}

          {summary.scope === 'global' && (
            <div className="kpi-card">
              <div className="kpi-icon-row">
                <div className="kpi-label">Generated Stock Value</div>
                <div className="kpi-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
                  <ShoppingBag size={18} />
                </div>
              </div>
              <div className="kpi-value" style={{ color: '#1D4ED8' }}>
                ₹{Number(summary.generated_stock_value || 0).toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: 12.5, color: '#64748B' }}>
                {summary.website_orders_count || 0} web orders • {summary.notify_subscribers_count || 0} waitlist leads
              </div>
            </div>
          )}

          <div className="kpi-card">
            <div className="kpi-icon-row">
              <div className="kpi-label">Customers</div>
              <div className="kpi-icon" style={{ background: '#EFF6FF', color: '#3B82F6' }}>
                <Car size={18} />
              </div>
            </div>
            <div className="kpi-value">
              {summary.scope === 'global'
                ? (summary.registered_customers_count ?? summary.customers_count ?? 0)
                : (summary.customers_count ?? 0)}
            </div>
            <div style={{ fontSize: 12.5, color: '#64748B' }}>
              {summary.scope === 'global'
                ? `${summary.customers_count || 0} tag owners • ${summary.web_accounts_count || 0} web OTP accounts`
                : 'Registered vehicle owners'}
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon-row">
              <div className="kpi-label">Open SOS Alerts</div>
              <div className="kpi-icon" style={{ background: '#FEF2F2', color: '#EF4444' }}>
                <ShieldAlert size={18} />
              </div>
            </div>
            <div className="kpi-value" style={{ color: summary.sos_new > 0 ? '#DC2626' : '#0F172A' }}>
              {summary.sos_new + summary.sos_acknowledged}
            </div>
            <div style={{ fontSize: 12.5, color: '#64748B' }}>
              {summary.sos_new} New • {summary.sos_acknowledged} In Progress • {summary.sos_resolved} Resolved
            </div>
          </div>

          {summary.scope === 'apartment' && (
            <div className="kpi-card">
              <div className="kpi-icon-row">
                <div className="kpi-label">Security Guards</div>
                <div className="kpi-icon" style={{ background: '#FFF0F6', color: '#FF2B85' }}>
                  <Users size={18} />
                </div>
              </div>
              <div className="kpi-value">{summary.security_staff_count}</div>
              <div style={{ fontSize: 12.5, color: '#64748B' }}>Assigned to your apartment</div>
            </div>
          )}

          {summary.scope === 'global' && (
            <div className="kpi-card">
              <div className="kpi-icon-row">
                <div className="kpi-label">Exotel Calls</div>
                <div className="kpi-icon" style={{ background: '#FFF0F6', color: '#FF2B85' }}>
                  <PhoneCall size={18} />
                </div>
              </div>
              <div className="kpi-value">{summary.calls_count}</div>
              <div style={{ fontSize: 12.5, color: '#64748B' }}>{summary.users_count} active team accounts</div>
            </div>
          )}
        </div>
      )}

      {/* Sector-Wise Total QR Stickers Breakdown (Global Admin) */}
      {summary?.scope === 'global' && Array.isArray(summary.sectors_breakdown) && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-header" style={{ marginBottom: 14 }}>
            <div>
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Layers size={18} color="#2563EB" /> Total QR Stickers — Sector Wise ({summary.total_qrs || 0})
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748B' }}>
                Live sticker counts broken down by every sector including Website Orders, Apartments, Petrol Bunks &amp; Super Markets.
              </p>
            </div>
            <Link to="/qr-stickers" className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
              Open QR &amp; Sector Studio
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            {summary.sectors_breakdown.map((sec) => {
              const total = Number(sec.total_stickers || 0);
              const active = Number(sec.active_stickers || 0);
              const pct = total > 0 ? Math.round((active / total) * 100) : 0;
              return (
                <Link
                  key={sec.id}
                  to={`/qr-stickers?sector_id=${sec.id}`}
                  style={{
                    textDecoration: 'none',
                    color: 'inherit',
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    background: '#F8FAFC',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span style={{ width: 9, height: 9, borderRadius: '50%', background: sec.accent_color || '#2563EB' }} />
                      <strong style={{ fontSize: 14 }}>{sec.name}</strong>
                    </div>
                    <span className="mono" style={{ fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: '#FFFFFF', border: '1px solid #E2E8F0' }}>
                      {sec.code}
                    </span>
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#0F172A' }}>{total}</div>
                  <div style={{ fontSize: 12, color: '#475569', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ color: '#059669', fontWeight: 700 }}>{active} Active</span>
                    <span>•</span>
                    <span style={{ color: '#D97706', fontWeight: 700 }}>{sec.pending_stickers || 0} Ready</span>
                    {Number(sec.deactivated_stickers || 0) > 0 && (
                      <>
                        <span>•</span>
                        <span style={{ color: '#DC2626', fontWeight: 700 }}>{sec.deactivated_stickers} Off</span>
                      </>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#334155', display: 'flex', justifyContent: 'space-between', gap: 6, background: '#FFFFFF', padding: '5px 8px', borderRadius: 8, border: '1px solid #E2E8F0' }}>
                    <span>
                      Active Rev: <strong style={{ color: '#059669' }}>₹{Number(sec.active_revenue || 0).toLocaleString('en-IN')}</strong>
                    </span>
                    <span>
                      Stock: <strong>₹{Number(sec.generated_value || 0).toLocaleString('en-IN')}</strong>
                    </span>
                  </div>
                  <div style={{ height: 5, borderRadius: 999, background: '#E2E8F0', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: sec.accent_color || '#2563EB' }} />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldAlert size={18} color="#EF4444" /> Latest Emergency SOS Alerts
            </h3>
            {hasPermission('sos.view') && (
              <Link to="/sos-alerts" className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
                See All
              </Link>
            )}
          </div>
          {recentSos.length === 0 ? (
            <div style={{ color: '#64748B', fontSize: 14 }}>No emergency alerts right now.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Alert</th>
                    <th>Type</th>
                    <th>Vehicle & Flat</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSos.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <div className="mono" style={{ fontWeight: 700 }}>{a.alert_code}</div>
                        <div style={{ fontSize: 12, color: '#64748B' }}>{a.apartment_name}</div>
                      </td>
                      <td style={{ textTransform: 'capitalize', fontWeight: 700 }}>{a.alert_type}</td>
                      <td>
                        <span className="plate-pill" style={{ fontSize: 11.5 }}>{a.vehicle_reg_number}</span>
                        <div style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>
                          {a.customer_name} • {a.block}-{a.flat_number}
                        </div>
                      </td>
                      <td>{statusBadge(a.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Quick Shortcuts</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="alert alert-info">
              <div>
                <strong>What is active right now:</strong> All emergency SOS alerts are saved and shown here on the dashboard (New, Acknowledged, Resolved). Wrong parking alerts and SMS/Push alerts are saved for Phase 2.
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
              {hasPermission('apartments.view') && (
                <Link to="/apartments" className="btn btn-secondary" style={{ textDecoration: 'none', justifyContent: 'flex-start' }}>
                  <Building2 size={16} color="#FF2B85" /> Apartments
                </Link>
              )}
              {hasPermission('customers.view') && (
                <Link to="/customers" className="btn btn-secondary" style={{ textDecoration: 'none', justifyContent: 'flex-start' }}>
                  <Car size={16} color="#FF2B85" /> Customers & Vehicles
                </Link>
              )}
              {hasPermission('calls.view_logs') && (
                <Link to="/call-logs" className="btn btn-secondary" style={{ textDecoration: 'none', justifyContent: 'flex-start' }}>
                  <PhoneCall size={16} color="#FF2B85" /> Call History
                </Link>
              )}
              {hasPermission('users.view') && (
                <Link to="/access-control" className="btn btn-secondary" style={{ textDecoration: 'none', justifyContent: 'flex-start' }}>
                  <Users size={16} color="#FF2B85" /> {hasPermission('users.manage') ? 'Team & Access' : 'Security Team'}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
