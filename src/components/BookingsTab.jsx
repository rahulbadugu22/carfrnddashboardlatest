import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Calendar,
  Clock,
  Car,
  CheckCircle2,
  AlertTriangle,
  Play,
  Check,
  X,
  Search,
  Plus,
  RefreshCw,
  Building2,
  User,
  Phone,
  Gauge,
  Sparkles,
  ShieldAlert
} from 'lucide-react';
import { API_ENDPOINTS } from '../config/api';

export default function BookingsTab() {
  const [bookings, setBookings] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState(null);

  // Filters
  const [selectedBranchId, setSelectedBranchId] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [search, setSearch] = useState('');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [actionBooking, setActionBooking] = useState(null);
  const [actionType, setActionType] = useState(null); // 'start' | 'complete' | 'cancel'
  const [cancelReason, setCancelReason] = useState('');

  // New Booking Form
  const [form, setForm] = useState({
    branch_id: '',
    customer_name: '',
    customer_phone: '',
    vehicle_reg_no: '',
    vehicle_model: 'Sedan / SUV',
    service_name: 'Express Foam Wash',
    service_price: 399,
    duration_minutes: 30,
    scheduled_slot: new Date(Date.now() + 3600000).toISOString().slice(0, 16)
  });

  const showToast = (msg, isError = false) => {
    setToastMsg({ text: msg, isError });
    setTimeout(() => setToastMsg(null), 4000);
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [bkRes, brRes] = await Promise.all([
        fetch(API_ENDPOINTS.serviceBookings),
        fetch(API_ENDPOINTS.branches)
      ]);

      if (bkRes.ok) {
        const bkData = await bkRes.json();
        setBookings(Array.isArray(bkData) ? bkData : (bkData.bookings || []));
      }
      if (brRes.ok) {
        const brData = await brRes.json();
        const list = Array.isArray(brData) ? brData : (brData.branches || []);
        setBranches(list);
        if (list.length > 0 && !form.branch_id) {
          setForm(prev => ({ ...prev, branch_id: list[0].id }));
        }
      }
    } catch (err) {
      console.error('Error loading service bookings:', err);
      showToast('Failed to load bookings. Check connection.', true);
    } finally {
      setLoading(false);
    }
  }, [form.branch_id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Filtered Bookings
  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      if (selectedBranchId !== 'ALL' && b.branch_id !== selectedBranchId) return false;
      if (selectedStatus !== 'ALL' && b.status !== selectedStatus) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchCode = b.booking_code?.toLowerCase().includes(q);
        const matchCust = b.customer_name?.toLowerCase().includes(q);
        const matchPhone = b.customer_phone?.toLowerCase().includes(q);
        const matchPlate = b.vehicle_reg_no?.toLowerCase().includes(q);
        const matchService = b.service_name?.toLowerCase().includes(q);
        if (!matchCode && !matchCust && !matchPhone && !matchPlate && !matchService) return false;
      }
      return true;
    });
  }, [bookings, selectedBranchId, selectedStatus, search]);

  // Metrics
  const stats = useMemo(() => {
    const total = bookings.length;
    const inProgress = bookings.filter(b => b.status === 'in_progress').length;
    const completed = bookings.filter(b => b.status === 'completed').length;
    const delayed = bookings.filter(b => (b.delay_minutes || 0) > 10).length;
    const onTimeRate = total > 0 ? Math.round(((total - delayed) / total) * 100) : 100;
    const totalBays = branches.reduce((acc, b) => acc + (b.wash_bays || 3), 0);

    return { total, inProgress, completed, onTimeRate, totalBays };
  }, [bookings, branches]);

  // Selected branch details
  const currentBranch = useMemo(() => {
    if (selectedBranchId === 'ALL') return null;
    return branches.find(b => b.id === selectedBranchId) || null;
  }, [selectedBranchId, branches]);

  // Create Booking
  const handleCreateBooking = async (e) => {
    e.preventDefault();
    if (!form.branch_id || !form.customer_name || !form.customer_phone || !form.vehicle_reg_no) {
      showToast('Please fill in all required booking details', true);
      return;
    }

    try {
      const res = await fetch(API_ENDPOINTS.serviceBookings, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to create booking');
      }

      showToast(`Booking created successfully for ${form.vehicle_reg_no}`);
      setIsAddModalOpen(false);
      setForm({
        branch_id: branches[0]?.id || '',
        customer_name: '',
        customer_phone: '',
        vehicle_reg_no: '',
        vehicle_model: 'Sedan / SUV',
        service_name: 'Express Foam Wash',
        service_price: 399,
        duration_minutes: 30,
        scheduled_slot: new Date(Date.now() + 3600000).toISOString().slice(0, 16)
      });
      fetchData();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  // Status Action (Start Service, Complete, Cancel)
  const handleBookingAction = async () => {
    if (!actionBooking) return;

    try {
      let body = {};
      if (actionType === 'start') {
        body = {
          status: 'in_progress',
          actual_start: new Date().toISOString()
        };
      } else if (actionType === 'complete') {
        body = {
          status: 'completed',
          actual_completion: new Date().toISOString()
        };
      } else if (actionType === 'cancel') {
        body = {
          status: 'cancelled',
          cancellation_reason: cancelReason || 'Customer requested cancellation'
        };
      }

      const res = await fetch(API_ENDPOINTS.updateBookingStatus(actionBooking.id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to update booking status');
      }

      showToast(`Booking ${actionBooking.booking_code} marked as ${body.status}`);
      setActionBooking(null);
      setActionType(null);
      setCancelReason('');
      fetchData();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const getStatusPill = (status) => {
    switch (status) {
      case 'confirmed':
        return (
          <span className="status-pill blue">
            <Calendar size={12} /> Confirmed Slot
          </span>
        );
      case 'in_progress':
        return (
          <span className="status-pill magenta">
            <Clock size={12} /> In Bay Service
          </span>
        );
      case 'completed':
        return (
          <span className="status-pill green">
            <CheckCircle2 size={12} /> Completed
          </span>
        );
      case 'cancelled':
        return (
          <span className="status-pill alert">
            <X size={12} /> Cancelled
          </span>
        );
      default:
        return (
          <span className="status-pill blue">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="page-content">
      {/* Toast Notification */}
      {toastMsg && (
        <div style={{
          position: 'fixed',
          top: 24,
          right: 28,
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 20px',
          borderRadius: 12,
          background: toastMsg.isError ? '#DC2626' : '#059669',
          color: '#FFFFFF',
          fontWeight: 700,
          fontSize: '0.88rem',
          boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
          animation: 'modalPop 0.2s ease-out'
        }}>
          {toastMsg.isError ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* Header Row */}
      <div className="page-header-row">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h1 className="page-title">Capacity & Service Bookings</h1>
            <span className="brand-tag-badge">
              Slot Engine 2026
            </span>
          </div>
          <p className="page-subtitle">
            Wash bay capacity management, slot allocation, live vehicle turnaround tracking, and delay monitoring.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn-secondary" onClick={fetchData}>
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>

          <button className="btn-primary" onClick={() => setIsAddModalOpen(true)}>
            <Plus size={16} />
            <span>New Service Booking</span>
          </button>
        </div>
      </div>

      {/* 4 Side-by-Side Stat Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-top">
            <div className="stat-icon-wrap blue">
              <Calendar size={22} />
            </div>
            <span className="stat-trend neutral">All Hubs</span>
          </div>
          <div className="stat-label">Total Bookings</div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-hint">Across all partner workshop branches</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div className="stat-icon-wrap amber">
              <Car size={22} />
            </div>
            <span className="stat-trend neutral" style={{ background: '#FFFBEB', color: '#D97706' }}>Active</span>
          </div>
          <div className="stat-label">Active in Bays</div>
          <div className="stat-value" style={{ color: '#D97706' }}>{stats.inProgress}</div>
          <div className="stat-hint">Currently undergoing wash / detailing</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div className="stat-icon-wrap green">
              <Gauge size={22} />
            </div>
            <span className="stat-trend up">Target &gt;95%</span>
          </div>
          <div className="stat-label">On-Time Turnaround</div>
          <div className="stat-value" style={{ color: '#059669' }}>{stats.onTimeRate}%</div>
          <div className="stat-hint">Vehicles completed within &plusmn;10m variance</div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div className="stat-icon-wrap magenta">
              <Building2 size={22} />
            </div>
            <span className="stat-trend neutral">{branches.length} Locations</span>
          </div>
          <div className="stat-label">Network Bay Capacity</div>
          <div className="stat-value">{stats.totalBays} Bays</div>
          <div className="stat-hint">Total concurrent washing bays enabled</div>
        </div>
      </div>

      {/* Branch Capacity Details Banner */}
      {currentBranch && (
        <div className="dashboard-card" style={{ padding: '16px 22px', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div className="stat-icon-wrap blue" style={{ width: 44, height: 44 }}>
                <Building2 size={22} />
              </div>
              <div>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>
                  {currentBranch.branch_name} <span style={{ color: '#64748B', fontWeight: 600 }}>({currentBranch.business_display_name})</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: 2 }}>
                  {currentBranch.address}, {currentBranch.city} — Manager: <strong style={{ color: '#0F172A' }}>{currentBranch.branch_manager}</strong>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 24, alignItems: 'center', textAlign: 'center' }}>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 800 }}>Wash Bays</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0284C7', marginTop: 2 }}>{currentBranch.wash_bays || 3} Bays</div>
              </div>
              <div style={{ width: 1, height: 32, background: '#E2E8F0' }} />
              <div>
                <div style={{ fontSize: '0.72rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 800 }}>Workers</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#059669', marginTop: 2 }}>{currentBranch.dedicated_workers || 4} Staff</div>
              </div>
              <div style={{ width: 1, height: 32, background: '#E2E8F0' }} />
              <div>
                <div style={{ fontSize: '0.72rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 800 }}>Throughput</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#D97706', marginTop: 2 }}>{currentBranch.cars_per_hour || 4} Cars / Hr</div>
              </div>
              <div style={{ width: 1, height: 32, background: '#E2E8F0' }} />
              <div>
                <div style={{ fontSize: '0.72rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 800 }}>Slot Interval</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', marginTop: 2 }}>{currentBranch.slot_interval_minutes || 30} Mins</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="dashboard-card" style={{ padding: '14px 18px', marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Search Box */}
          <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: 12, color: '#94A3B8' }} />
            <input
              type="text"
              placeholder="Search booking code, customer, vehicle plate, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 14px 9px 38px',
                borderRadius: 10,
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                color: '#0F172A',
                fontSize: '0.88rem',
                outline: 'none',
                fontFamily: 'inherit'
              }}
            />
          </div>

          {/* Branch Filter */}
          <div style={{ minWidth: 220 }}>
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 14px',
                borderRadius: 10,
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                color: '#0F172A',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit'
              }}
            >
              <option value="ALL">All Branches & Locations</option>
              {branches.map(br => (
                <option key={br.id} value={br.id}>
                  {br.branch_name} ({br.city})
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div style={{ minWidth: 180 }}>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 14px',
                borderRadius: 10,
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                color: '#0F172A',
                fontSize: '0.88rem',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit'
              }}
            >
              <option value="ALL">All Booking Statuses</option>
              <option value="confirmed">Confirmed Slot</option>
              <option value="in_progress">In Bay Service</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bookings Table Card */}
      <div className="dashboard-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-header" style={{ padding: '20px 24px', borderBottom: '1px solid #E2E8F0', margin: 0 }}>
          <div className="card-title-wrap">
            <h3 style={{ margin: 0, color: '#0F172A' }}>Service Bookings Ledger</h3>
            <p style={{ margin: '2px 0 0 0' }}>Live status of scheduled workshop and washing appointments</p>
          </div>
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748B' }}>
            Showing {filteredBookings.length} bookings
          </span>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Booking / Service</th>
                <th>Customer & Vehicle</th>
                <th>Workshop Branch</th>
                <th>Scheduled Slot</th>
                <th>Timings & Delay</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ padding: 48, textAlign: 'center', color: '#64748B' }}>
                    <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 8px auto', display: 'block', color: '#FF2B85' }} />
                    Loading slot bookings...
                  </td>
                </tr>
              ) : filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: 48, textAlign: 'center', color: '#64748B' }}>
                    <Car size={36} style={{ margin: '0 auto 12px auto', opacity: 0.3, color: '#0F172A' }} />
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>No Service Bookings Found</div>
                    <div style={{ fontSize: '0.84rem', marginTop: 4 }}>
                      Create a new slot booking for walk-in or booked customers to track bay capacity.
                    </div>
                  </td>
                </tr>
              ) : (
                filteredBookings.map(b => {
                  const isDelayed = (b.delay_minutes || 0) > 10;
                  return (
                    <tr key={b.id}>
                      {/* Code & Service */}
                      <td>
                        <div style={{ fontFamily: 'monospace', fontWeight: 800, color: '#0284C7', fontSize: '0.88rem' }}>
                          {b.booking_code}
                        </div>
                        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0F172A', marginTop: 2 }}>
                          {b.service_name}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: '#059669', fontWeight: 700, marginTop: 2 }}>
                          ₹{parseFloat(b.service_price || 0).toLocaleString('en-IN')}
                        </div>
                      </td>

                      {/* Customer & Vehicle */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#0F172A' }}>
                          <User size={13} style={{ color: '#64748B' }} />
                          {b.customer_name}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: '#64748B', marginTop: 2 }}>
                          <Phone size={11} /> {b.customer_phone}
                        </div>
                        <div style={{
                          display: 'inline-block',
                          marginTop: 4,
                          padding: '2px 8px',
                          borderRadius: 6,
                          background: '#F1F5F9',
                          border: '1px solid #E2E8F0',
                          fontFamily: 'monospace',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          color: '#0F172A'
                        }}>
                          {b.vehicle_reg_no} <span style={{ color: '#64748B', fontWeight: 500 }}>({b.vehicle_model})</span>
                        </div>
                      </td>

                      {/* Branch */}
                      <td>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{b.branch_name}</div>
                        <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: 1 }}>{b.business_display_name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: 1 }}>{b.city}, {b.zone}</div>
                      </td>

                      {/* Slot & Duration */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#0F172A' }}>
                          <Calendar size={13} style={{ color: '#0284C7' }} />
                          {new Date(b.scheduled_slot).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: '#64748B', marginTop: 2 }}>
                          <Clock size={12} />
                          {new Date(b.scheduled_slot).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          <span style={{ color: '#94A3B8' }}>({b.duration_minutes}m)</span>
                        </div>
                      </td>

                      {/* Timings & Delay */}
                      <td>
                        {b.actual_start ? (
                          <div style={{ fontSize: '0.8rem', color: '#0F172A' }}>
                            Started: <strong>{new Date(b.actual_start).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</strong>
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                            Exp: {new Date(b.expected_start).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        )}

                        {b.status === 'completed' && b.actual_completion && (
                          <div style={{ fontSize: '0.8rem', color: '#059669', marginTop: 2 }}>
                            Done: <strong>{new Date(b.actual_completion).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</strong>
                          </div>
                        )}

                        {b.status !== 'cancelled' && (
                          <div style={{ marginTop: 4 }}>
                            {isDelayed ? (
                              <span className="status-pill alert">
                                <AlertTriangle size={11} /> +{b.delay_minutes}m Delay
                              </span>
                            ) : (
                              <span className="status-pill green">
                                <Check size={11} /> On-Time
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td>
                        {getStatusPill(b.status)}
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          {b.status === 'confirmed' && (
                            <button
                              onClick={() => {
                                setActionBooking(b);
                                setActionType('start');
                              }}
                              className="btn-primary"
                              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                              title="Start Bay Service"
                            >
                              <Play size={12} fill="#fff" /> Start
                            </button>
                          )}

                          {b.status === 'in_progress' && (
                            <button
                              onClick={() => {
                                setActionBooking(b);
                                setActionType('complete');
                              }}
                              className="btn-primary"
                              style={{ padding: '6px 12px', fontSize: '0.8rem', background: 'linear-gradient(135deg, #10B981, #059669)' }}
                              title="Mark Service Complete"
                            >
                              <Check size={13} /> Complete
                            </button>
                          )}

                          {b.status !== 'completed' && b.status !== 'cancelled' && (
                            <button
                              onClick={() => {
                                setActionBooking(b);
                                setActionType('cancel');
                              }}
                              className="btn-icon-action"
                              title="Cancel Booking"
                            >
                              <X size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: New Service Booking */}
      {isAddModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 20
        }}>
          <div style={{
            width: '100%',
            maxWidth: 580,
            background: '#FFFFFF',
            borderRadius: 20,
            padding: '28px 26px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            fontFamily: 'inherit'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="stat-icon-wrap magenta" style={{ width: 44, height: 44 }}>
                  <Calendar size={22} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                    Schedule Service Slot
                  </h3>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.84rem', color: '#64748B' }}>
                    Allocate wash bay and record vehicle arrival details
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="btn-icon-action"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateBooking}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 }}>
                {/* Branch Selection */}
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Select Workshop Branch *
                  </label>
                  <select
                    value={form.branch_id}
                    onChange={(e) => setForm({ ...form, branch_id: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      color: '#0F172A',
                      fontSize: '0.88rem',
                      fontFamily: 'inherit'
                    }}
                  >
                    {branches.map(br => (
                      <option key={br.id} value={br.id}>
                        {br.branch_name} ({br.city}) — {br.wash_bays || 3} Bays Available
                      </option>
                    ))}
                  </select>
                </div>

                {/* Customer Name */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Kumar"
                    value={form.customer_name}
                    onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      color: '#0F172A',
                      fontSize: '0.88rem',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                {/* Customer Phone */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Customer Phone *
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98765 43210"
                    value={form.customer_phone}
                    onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      color: '#0F172A',
                      fontSize: '0.88rem',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                {/* Vehicle Reg No */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Vehicle Reg No. *
                  </label>
                  <input
                    type="text"
                    placeholder="KA 01 AB 1234"
                    value={form.vehicle_reg_no}
                    onChange={(e) => setForm({ ...form, vehicle_reg_no: e.target.value.toUpperCase() })}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      color: '#0F172A',
                      fontSize: '0.88rem',
                      fontFamily: 'monospace'
                    }}
                  />
                </div>

                {/* Vehicle Model */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Vehicle Model / Class
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Hyundai Creta / Sedan"
                    value={form.vehicle_model}
                    onChange={(e) => setForm({ ...form, vehicle_model: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      color: '#0F172A',
                      fontSize: '0.88rem',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                {/* Service Name */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Service Requested *
                  </label>
                  <select
                    value={form.service_name}
                    onChange={(e) => {
                      const val = e.target.value;
                      let price = 399;
                      let dur = 30;
                      if (val === 'Full Deep Detailing') { price = 2499; dur = 90; }
                      else if (val === 'Ceramic Shield Coating') { price = 7999; dur = 180; }
                      else if (val === 'Interior Spa & Sanitization') { price = 1199; dur = 60; }
                      else if (val === 'Wheel Alignment & Balancing') { price = 750; dur = 40; }
                      setForm({ ...form, service_name: val, service_price: price, duration_minutes: dur });
                    }}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      color: '#0F172A',
                      fontSize: '0.88rem',
                      fontFamily: 'inherit'
                    }}
                  >
                    <option value="Express Foam Wash">Express Foam Wash</option>
                    <option value="Full Deep Detailing">Full Deep Detailing</option>
                    <option value="Interior Spa & Sanitization">Interior Spa & Sanitization</option>
                    <option value="Ceramic Shield Coating">Ceramic Shield Coating</option>
                    <option value="Wheel Alignment & Balancing">Wheel Alignment & Balancing</option>
                  </select>
                </div>

                {/* Service Price */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Service Price (₹)
                  </label>
                  <input
                    type="number"
                    value={form.service_price}
                    onChange={(e) => setForm({ ...form, service_price: parseFloat(e.target.value) || 0 })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      color: '#0F172A',
                      fontSize: '0.88rem',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                {/* Scheduled Slot */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Scheduled Slot *
                  </label>
                  <input
                    type="datetime-local"
                    value={form.scheduled_slot}
                    onChange={(e) => setForm({ ...form, scheduled_slot: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      color: '#0F172A',
                      fontSize: '0.88rem',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                {/* Duration */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Est. Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    value={form.duration_minutes}
                    onChange={(e) => setForm({ ...form, duration_minutes: parseInt(e.target.value, 10) || 30 })}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      color: '#0F172A',
                      fontSize: '0.88rem',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>
              </div>

              {/* Commission Rule Alert Box */}
              <div style={{
                background: '#FFF0F6',
                border: '1px solid #FFD6E8',
                borderRadius: 12,
                padding: '12px 16px',
                marginBottom: 20,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: '0.82rem',
                color: '#9F1239'
              }}>
                <ShieldAlert size={18} style={{ flexShrink: 0, color: '#E11D48' }} />
                <span>
                  <strong>Strict Commission Separation:</strong> Service revenue from car wash, detailing, tyre or repair transactions carries <strong>₹0 commission</strong> to field reps.
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Status Action Confirmation / Cancellation */}
      {actionBooking && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 20
        }}>
          <div style={{
            width: '100%',
            maxWidth: 460,
            background: '#FFFFFF',
            borderRadius: 20,
            padding: '26px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            fontFamily: 'inherit'
          }}>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
              {actionType === 'start' && 'Start Service in Bay'}
              {actionType === 'complete' && 'Complete Service Turnaround'}
              {actionType === 'cancel' && 'Cancel Service Booking'}
            </h3>

            <p style={{ fontSize: '0.88rem', color: '#64748B', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              {actionType === 'start' && `Confirm vehicle ${actionBooking.vehicle_reg_no} has entered the bay. Actual start time will be recorded now.`}
              {actionType === 'complete' && `Confirm ${actionBooking.service_name} for ${actionBooking.vehicle_reg_no} is finished and customer vehicle is ready for delivery.`}
              {actionType === 'cancel' && `Are you sure you want to cancel booking ${actionBooking.booking_code}? Please provide a reason.`}
            </p>

            {actionType === 'cancel' && (
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                  Cancellation Reason *
                </label>
                <textarea
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Customer rescheduled, bay maintenance issue..."
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    color: '#0F172A',
                    fontSize: '0.88rem',
                    fontFamily: 'inherit'
                  }}
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  setActionBooking(null);
                  setActionType(null);
                }}
                className="btn-secondary"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={handleBookingAction}
                className="btn-primary"
                style={{
                  background: actionType === 'cancel' ? '#DC2626' : (actionType === 'complete' ? '#059669' : undefined)
                }}
              >
                {actionType === 'start' && 'Confirm Bay Entry'}
                {actionType === 'complete' && 'Confirm Completion'}
                {actionType === 'cancel' && 'Cancel Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
