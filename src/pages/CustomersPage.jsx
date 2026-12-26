import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Car,
  Check,
  Copy,
  Download,
  Eye,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api';

export default function CustomersPage() {
  const [activeTab, setActiveTab] = useState('customers'); // 'customers' | 'notify'
  const [customers, setCustomers] = useState([]);
  const [stats, setStats] = useState({
    totalCustomers: 0,
    activeCustomers: 0,
    totalLinkedVehicles: 0,
    citiesCovered: 0,
    notifySubscribers: 0,
  });
  const [subscribers, setSubscribers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [notifySearch, setNotifySearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [custRes, subRes] = await Promise.all([
        api.getCustomers({ search, status: statusFilter, page, limit: 100 }),
        api.getNotifySubscribers().catch(() => ({ subscribers: [] })),
      ]);
      const list = custRes.customers || [];
      setCustomers(list);
      setTotalCustomers(Number(custRes.total ?? list.length));
      setTotalPages(Number(custRes.totalPages || 1));
      setStats(
        custRes.stats || {
          totalCustomers: list.length,
          activeCustomers: list.filter((c) => (c.status || 'active') === 'active').length,
          totalLinkedVehicles: list.reduce((a, c) => a + (c.vehicles?.length || 0), 0),
          citiesCovered: new Set(list.map((c) => c.city).filter(Boolean)).size,
          notifySubscribers: (subRes.subscribers || []).length,
        },
      );
      setSubscribers(subRes.subscribers || []);
    } catch (err) {
      setError(err.message || 'Failed to load customer directory');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    const t = setTimeout(loadAll, 160);
    return () => clearTimeout(t);
  }, [loadAll]);

  const handleCopy = (val, key) => {
    if (!val) return;
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const handleToggleAccountStatus = async (cust) => {
    const next = (cust.status || 'active') === 'active' ? 'inactive' : 'active';
    try {
      await api.updateCustomerAccountStatus(cust.phone, next);
      setCustomers((prev) => prev.map((c) => (c.phone === cust.phone ? { ...c, status: next } : c)));
      if (selectedCustomer?.phone === cust.phone) {
        setSelectedCustomer((prev) => ({ ...prev, status: next }));
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateSubscriberStatus = async (id, nextStatus) => {
    try {
      await api.updateNotifySubscriberStatus(id, nextStatus);
      setSubscribers((prev) => prev.map((s) => (s.id === id ? { ...s, status: nextStatus } : s)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteSubscriber = async (id) => {
    try {
      await api.deleteNotifySubscriber(id);
      setSubscribers((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredSubscribers = useMemo(() => {
    const q = notifySearch.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter(
      (s) =>
        (s.contact || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.service_name || '').toLowerCase().includes(q),
    );
  }, [subscribers, notifySearch]);

  const handleExportCsv = () => {
    if (activeTab === 'notify') {
      const headers = ['Contact', 'Email', 'Phone', 'Service', 'Source', 'Status', 'Submitted At'];
      const rows = filteredSubscribers.map((s) => [
        s.contact,
        s.email || '',
        s.phone || '',
        s.service_name || '',
        s.source_section || '',
        s.status || 'subscribed',
        s.created_at ? new Date(s.created_at).toLocaleString('en-IN') : '',
      ]);
      const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      link.download = `carfrnd-notify-waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      return;
    }

    const headers = ['Customer Name', 'Mobile', 'Email', 'City / Location', 'Source', 'Vehicles & Tags', 'Orders', 'Status', 'Joined Date'];
    const rows = customers.map((c) => [
      c.full_name || c.name || '',
      c.phone || '',
      c.email || '',
      c.location_summary || c.city || '',
      c.source || 'Website',
      (c.vehicles || []).map((v) => `${v.vehicle_reg_number} (#${v.sticker_id})`).join(' | '),
      c.orders_count || 0,
      c.status || 'active',
      c.created_at ? new Date(c.created_at).toLocaleDateString('en-IN') : '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    link.download = `carfrnd-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 25, fontWeight: 800 }}>Registered Customer Directory</h1>
          <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: 13.5 }}>
            Unified directory of Website OTP Signups, Tag Orders, QR Activations, Linked Vehicles, and Notify Emails.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadAll}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleExportCsv}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="kpi-grid" style={{ marginBottom: 0 }}>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-label">Total Customers</div>
            <div className="kpi-icon" style={{ background: '#FFF0F6', color: '#FF2B85' }}>
              <Users size={18} />
            </div>
          </div>
          <div className="kpi-value">{stats.totalCustomers || customers.length}</div>
          <div style={{ fontSize: 12.5, color: '#64748B' }}>Verified OTP, Orders &amp; QR Owners</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-label">Active Accounts</div>
            <div className="kpi-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>
              <UserCheck size={18} />
            </div>
          </div>
          <div className="kpi-value" style={{ color: '#059669' }}>
            {stats.activeCustomers ?? customers.length}
          </div>
          <div style={{ fontSize: 12.5, color: '#64748B' }}>Eligible for masked calls &amp; alerts</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-label">Linked Vehicles &amp; Tags</div>
            <div className="kpi-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              <Car size={18} />
            </div>
          </div>
          <div className="kpi-value">{stats.totalLinkedVehicles || 0}</div>
          <div style={{ fontSize: 12.5, color: '#64748B' }}>
            {stats.taggedCustomers ?? 0} tagged • {stats.untaggedCustomers ?? 0} no QR sticker yet
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-label">Notify / Email Leads</div>
            <div className="kpi-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>
              <Bell size={18} />
            </div>
          </div>
          <div className="kpi-value" style={{ color: '#D97706' }}>{subscribers.length}</div>
          <div style={{ fontSize: 12.5, color: '#64748B' }}>Website launch subscribers</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={activeTab === 'customers' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => setActiveTab('customers')}
        >
          <Users size={14} /> Customers Directory ({totalCustomers || customers.length})
        </button>
        <button
          type="button"
          className={activeTab === 'notify' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => setActiveTab('notify')}
        >
          <Mail size={14} /> Notify / Email Waitlist ({subscribers.length})
        </button>
      </div>

      {activeTab === 'customers' && (
        <div className="card">
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ position: 'relative', flex: '1 1 280px' }}>
              <Search
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
              />
              <input
                className="input"
                style={{ paddingLeft: 36 }}
                placeholder="Search customer name, mobile, email, city, vehicle no, or tag ID..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <select
              className="select"
              style={{ flex: '0 0 180px' }}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Customer Name</th>
                  <th>Mobile &amp; Email</th>
                  <th>City / Location</th>
                  <th>Vehicles &amp; Smart Tags</th>
                  <th>Orders</th>
                  <th>Status &amp; Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => {
                  const isActive = (c.status || 'active') === 'active';
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 14, color: '#0F172A' }}>
                          {c.full_name || c.name || 'CarFrnd Member'}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          <span className="badge badge-info">{c.source || 'Customer'}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Phone size={13} color="#0F172A" />
                          <span className="mono" style={{ fontWeight: 700 }}>{c.phone}</span>
                          <button
                            type="button"
                            title="Copy mobile"
                            onClick={() => handleCopy(c.phone, `ph-${c.id}`)}
                            style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 2 }}
                          >
                            {copiedKey === `ph-${c.id}` ? <Check size={13} color="#059669" /> : <Copy size={13} color="#94A3B8" />}
                          </button>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#64748B', marginTop: 3 }}>
                          <Mail size={12} />
                          <span>{c.email || '—'}</span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13 }}>
                          <MapPin size={13} color="#64748B" />
                          <span>{c.location_summary || c.city || 'India'}</span>
                        </div>
                        {c.emergency_contact && (
                          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                            Emergency: <span className="mono">{c.emergency_contact}</span>
                          </div>
                        )}
                      </td>
                      <td>
                        {(c.vehicles || []).length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                            {c.vehicles.map((v) => (
                              <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span className="mono" style={{ fontWeight: 700, fontSize: 12, padding: '2px 7px', borderRadius: 6, background: '#FEF9C3', border: '1px solid #FDE047' }}>
                                  {v.vehicle_reg_number}
                                </span>
                                <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: '#FF2B85' }}>
                                  #{v.sticker_id}
                                </span>
                                <span style={{ fontSize: 11.5, color: '#64748B' }}>
                                  {[v.vehicle_make, v.vehicle_model].filter(Boolean).join(' ')}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 9px',
                              borderRadius: 999,
                              fontSize: 11.5,
                              fontWeight: 700,
                              background: '#FEF3C7',
                              color: '#B45309',
                              border: '1px solid #FDE68A',
                            }}
                          >
                            No QR Sticker Tagged
                          </span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
                          <ShoppingBag size={13} color="#2563EB" />
                          <span>{c.orders_count || 0}</span>
                        </div>
                        {c.created_at && (
                          <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                            Joined {new Date(c.created_at).toLocaleDateString('en-IN')}
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span className={`badge ${isActive ? 'badge-success' : 'badge-danger'}`}>
                            {isActive ? 'Active' : 'Inactive'}
                          </span>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setSelectedCustomer(c)}
                          >
                            <Eye size={13} /> Details
                          </button>
                          {c.account_id && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleToggleAccountStatus(c)}
                            >
                              {isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!loading && customers.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: '#64748B' }}>
                      No customers match this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalCustomers > 0 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
                paddingTop: 12,
                marginTop: 8,
                borderTop: '1px solid #E2E8F0',
                fontSize: 12.5,
                color: '#475569',
              }}
            >
              <span>
                Showing <strong>{customers.length}</strong> of <strong>{totalCustomers}</strong> customers (Page {page} of {totalPages})
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'notify' && (
        <div className="card">
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
            <div style={{ position: 'relative', flex: '1 1 280px' }}>
              <Search
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
              />
              <input
                className="input"
                style={{ paddingLeft: 36 }}
                placeholder="Search submitted email, mobile, or service..."
                value={notifySearch}
                onChange={(e) => setNotifySearch(e.target.value)}
              />
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Submitted Email / Mobile</th>
                  <th>Service Interest</th>
                  <th>Source Section</th>
                  <th>Submitted Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubscribers.map((sub) => (
                  <tr key={sub.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: '#0F172A' }}>{sub.contact}</div>
                      <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                        {sub.email ? `Email: ${sub.email}` : `Mobile: ${sub.phone}`}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-info">{sub.service_name}</span>
                    </td>
                    <td className="mono" style={{ fontSize: 12, color: '#475569' }}>
                      {sub.source_section}
                    </td>
                    <td style={{ fontSize: 12.5, color: '#475569' }}>
                      {sub.created_at ? new Date(sub.created_at).toLocaleString('en-IN') : '—'}
                    </td>
                    <td>
                      <select
                        className="select"
                        style={{ minWidth: 130, padding: '6px 10px' }}
                        value={sub.status || 'subscribed'}
                        onChange={(e) => handleUpdateSubscriberStatus(sub.id, e.target.value)}
                      >
                        <option value="subscribed">Subscribed</option>
                        <option value="notified">Notified</option>
                        <option value="converted">Converted</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ color: '#DC2626' }}
                        onClick={() => handleDeleteSubscriber(sub.id)}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {!loading && filteredSubscribers.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: '#64748B' }}>
                      No "Notify Me" submissions yet. Submissions from the website Auto Services and Doorstep Wash forms appear here immediately.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div className="modal-backdrop" onClick={() => setSelectedCustomer(null)}>
          <div className="modal-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <h3 className="card-title">{selectedCustomer.full_name || selectedCustomer.name}</h3>
                <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748B' }}>
                  {selectedCustomer.source} • Mobile: {selectedCustomer.phone}
                  {selectedCustomer.email ? ` • ${selectedCustomer.email}` : ''}
                </p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedCustomer(null)}>
                <X size={15} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>
                  LINKED VEHICLES &amp; QR STICKERS ({(selectedCustomer.vehicles || []).length})
                </div>
                {(selectedCustomer.vehicles || []).length === 0 ? (
                  <div style={{ fontSize: 13, color: '#64748B' }}>No vehicles linked yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {selectedCustomer.vehicles.map((v) => (
                      <div
                        key={v.id}
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          border: '1px solid #E2E8F0',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 8,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 800 }} className="mono">
                            {v.vehicle_reg_number} — TAG #{v.sticker_id}
                          </div>
                          <div style={{ fontSize: 12.5, color: '#64748B' }}>
                            {[v.vehicle_make, v.vehicle_model, v.sector_name].filter(Boolean).join(' • ')}
                          </div>
                          {v.sector_data_json && Object.keys(v.sector_data_json).length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                              {Object.entries(v.sector_data_json)
                                .filter(([k, val]) => val && k !== 'apartment_id')
                                .map(([k, val]) => (
                                  <span key={k} className="badge badge-neutral" style={{ fontSize: 11 }}>
                                    {k.replace(/_/g, ' ')}: {String(val)}
                                  </span>
                                ))}
                            </div>
                          )}
                        </div>
                        <span className={`badge ${v.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                          {v.status === 'active' ? 'Active' : v.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(selectedCustomer.orders || []).length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>
                    WEBSITE ORDERS ({selectedCustomer.orders.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {selectedCustomer.orders.map((o) => (
                      <div
                        key={o.id}
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          background: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          display: 'flex',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: 8,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700 }} className="mono">
                            {o.order_id}{o.vehicle_no ? ` • ${o.vehicle_no}` : ''}
                          </div>
                          <div style={{ fontSize: 12, color: '#64748B' }}>
                            {o.quantity} tag(s) • ₹{o.total_price} • Tracking: {o.tracking_number}
                          </div>
                        </div>
                        <span className="badge badge-blue">{o.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
