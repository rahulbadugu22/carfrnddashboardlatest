import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Users, 
  UserPlus, 
  MapPin, 
  Shield, 
  Briefcase, 
  Phone, 
  Mail, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Search, 
  Filter, 
  ArrowRightLeft, 
  Building2, 
  RefreshCw, 
  Award, 
  Edit3, 
  ChevronRight,
  Check,
  X,
  Plus
} from 'lucide-react';
import { API_ENDPOINTS } from '../config/api';

import GeoFilter from './GeoFilter';

export const STAFF_ROLES = [
  'Super Admin',
  'State Representative',
  'Zone Representative',
  'Regional Manager',
  'District Representative',
  'Sales Representative',
  'Field Executive',
  'Onboarding Executive',
  'Operations Executive',
  'Customer Support',
  'Finance Executive'
];

export const STAFF_STATUSES = [
  'active',
  'on_leave',
  'suspended',
  'transferred',
  'resigned',
  'deactivated'
];

export default function StaffManagementTab() {
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [geoStateFilter, setGeoStateFilter] = useState('ALL');
  const [geoZoneFilter, setGeoZoneFilter] = useState('ALL');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  // Form State
  const [staffForm, setStaffForm] = useState({
    name: '',
    mobile: '',
    email: '',
    employee_id: '',
    role_name: 'Zone Representative',
    reporting_manager_id: '',
    state: 'Karnataka',
    region_district: 'Bengaluru Urban',
    zone: 'Bengaluru South',
    pincodes: '',
    incentive_plan: 'CarFrnd 2026 Field Incentive Plan'
  });

  const [transferForm, setTransferForm] = useState({
    state: '',
    region_district: '',
    zone: '',
    reporting_manager_id: ''
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(API_ENDPOINTS.staff);
      if (res.ok) {
        const data = await res.json();
        setStaffList(data.staff || []);
      }
    } catch (err) {
      console.error('Error loading staff directory:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  // Filtered List
  const filteredStaff = useMemo(() => {
    return staffList.filter(s => {
      const sTerm = search.toLowerCase();
      const matchesSearch = 
        !sTerm || 
        s.name.toLowerCase().includes(sTerm) ||
        s.email.toLowerCase().includes(sTerm) ||
        s.mobile.includes(sTerm) ||
        s.staff_id.toLowerCase().includes(sTerm);

      const matchesRole = roleFilter === 'ALL' || s.role_name === roleFilter;
      const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
      const matchesState = geoStateFilter === 'ALL' || s.state === geoStateFilter;
      const matchesZone = geoZoneFilter === 'ALL' || s.zone === geoZoneFilter;

      return matchesSearch && matchesRole && matchesStatus && matchesState && matchesZone;
    });
  }, [staffList, search, roleFilter, statusFilter, geoStateFilter, geoZoneFilter]);

  // Handle Open Add
  const handleOpenAddStaff = () => {
    setStaffForm({
      name: '',
      mobile: '',
      email: '',
      employee_id: '',
      role_name: 'Zone Representative',
      reporting_manager_id: staffList.find(s => s.role_name === 'State Representative')?.id || '',
      state: 'Karnataka',
      region_district: 'Bengaluru Urban',
      zone: 'Bengaluru South',
      pincodes: '560001, 560038, 560095',
      incentive_plan: 'CarFrnd 2026 Field Incentive Plan'
    });
    setIsAddModalOpen(true);
  };

  // Handle Save Staff
  const handleSaveStaff = async (e) => {
    e.preventDefault();
    if (!staffForm.name || !staffForm.mobile || !staffForm.email) {
      alert('Name, Mobile, and Email are required.');
      return;
    }

    try {
      const res = await fetch(API_ENDPOINTS.staff, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(staffForm)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || 'Failed to add staff member.');
        return;
      }

      showToast(`Added staff: ${data.staff.name} (${data.staff.staff_id})`);
      setIsAddModalOpen(false);
      fetchStaff();
    } catch (err) {
      console.error('Save staff error:', err);
    }
  };

  // Handle Open Transfer
  const handleOpenTransfer = (staff) => {
    setSelectedStaff(staff);
    setTransferForm({
      state: staff.state || 'Karnataka',
      region_district: staff.region_district || '',
      zone: staff.zone || '',
      reporting_manager_id: staff.reporting_manager_id || ''
    });
    setIsTransferModalOpen(true);
  };

  // Handle Submit Transfer
  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (!selectedStaff) return;

    try {
      const res = await fetch(API_ENDPOINTS.staffById(selectedStaff.id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...transferForm,
          status: 'active'
        })
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Transferred ${selectedStaff.name} to Zone: ${transferForm.zone}`);
        setIsTransferModalOpen(false);
        fetchStaff();
      }
    } catch (err) {
      console.error('Transfer error:', err);
    }
  };

  return (
    <div>
      {/* Toast Alert */}
      {toastMsg && (
        <div style={{
          position: 'fixed',
          top: 24,
          right: 24,
          zIndex: 999999,
          background: '#0F172A',
          color: '#FFFFFF',
          padding: '12px 20px',
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)',
          borderLeft: '4px solid #10B981'
        }}>
          <CheckCircle2 size={18} color="#10B981" />
          <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{toastMsg}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Internal Staff Hierarchy & Territory Coverage</h1>
          <p className="page-subtitle">
            Configure flexible reporting structures, assign State Representatives and field Zone Representatives across operational zones and pincodes.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn-secondary" onClick={fetchStaff} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin-animation' : ''} />
            <span>Refresh</span>
          </button>
          <button className="btn-primary" onClick={handleOpenAddStaff}>
            <UserPlus size={16} />
            <span>Add Staff Member</span>
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards (Side-by-side) */}
      <div 
        className="stat-grid" 
        style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', 
          gap: 16, 
          marginBottom: 24 
        }}
      >
        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                Total Internal Staff
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                {staffList.length}
              </div>
            </div>
            <div className="stat-icon-wrap blue" style={{ width: 40, height: 40, borderRadius: 10, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Users size={22} color="#0B3C95" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 700, marginTop: 10 }}>
            {staffList.filter(s => s.status === 'active').length} Active on Field
          </div>
        </div>

        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                State Representatives
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                {staffList.filter(s => s.role_name === 'State Representative').length}
              </div>
            </div>
            <div className="stat-icon-wrap magenta" style={{ width: 40, height: 40, borderRadius: 10, background: '#FDF2F8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Shield size={22} color="#FF2B85" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 10 }}>
            State-level supervisory management
          </div>
        </div>

        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                Zone Field Reps
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0B3C95', marginTop: 4 }}>
                {staffList.filter(s => s.role_name === 'Zone Representative').length}
              </div>
            </div>
            <div className="stat-icon-wrap green" style={{ width: 40, height: 40, borderRadius: 10, background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Briefcase size={22} color="#10B981" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 700, marginTop: 10 }}>
            ₹500 Onboarding Incentive Eligible
          </div>
        </div>

        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                Territories Covered
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                {new Set(staffList.map(s => s.zone)).size}
              </div>
            </div>
            <div className="stat-icon-wrap amber" style={{ width: 40, height: 40, borderRadius: 10, background: '#FFFBEB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <MapPin size={22} color="#F59E0B" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 10 }}>
            Active operational zones
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="dashboard-card" style={{ padding: '14px 18px', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ position: 'relative', width: 240 }}>
            <Search size={15} color="#94A3B8" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search staff name, ID, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', padding: '7px 10px 7px 32px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem', fontWeight: 600, background: '#FFF' }}
            >
              <option value="ALL">All Roles</option>
              {STAFF_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem', fontWeight: 600, background: '#FFF' }}
            >
              <option value="ALL">All Statuses</option>
              {STAFF_STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ').toUpperCase()}</option>)}
            </select>
            
            <GeoFilter 
              selectedState={geoStateFilter}
              onStateChange={setGeoStateFilter}
              selectedZone={geoZoneFilter}
              onZoneChange={setGeoZoneFilter}
              data={staffList}
              zoneLabel="City/Zone"
            />
          </div>
        </div>
      </div>

      {/* Staff Directory Table */}
      <div className="dashboard-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Staff Member</th>
                <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Role & Reporting</th>
                <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Assigned Territory</th>
                <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Pipeline Work</th>
                <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Status</th>
                <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
                    No staff records found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredStaff.map(staff => (
                  <tr key={staff.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A' }}>
                        {staff.name}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#64748B', display: 'flex', gap: 8, alignItems: 'center', marginTop: 2 }}>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0B3C95' }}>{staff.staff_id}</span>
                        <span>•</span>
                        <span>{staff.mobile}</span>
                      </div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <span style={{
                        display: 'inline-flex',
                        padding: '3px 8px',
                        borderRadius: 6,
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        background: staff.role_name === 'State Representative' ? '#EEF2FF' : '#F1F5F9',
                        color: staff.role_name === 'State Representative' ? '#0B3C95' : '#334155'
                      }}>
                        {staff.role_name}
                      </span>
                      <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 4 }}>
                        Manager: <strong>{staff.reporting_manager_name || 'Direct / Super Admin'}</strong>
                      </div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A' }}>
                        {staff.zone}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 2 }}>
                        {staff.state} • {staff.region_district || 'District HQ'}
                      </div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A' }}>
                        {staff.assigned_leads_count || 0} Leads Assigned
                      </div>
                      <span style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 700 }}>
                        {staff.converted_leads_count || 0} Onboarded
                      </span>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '3px 8px',
                        borderRadius: 6,
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        background: staff.status === 'active' ? '#ECFDF5' : '#F3F4F6',
                        color: staff.status === 'active' ? '#059669' : '#6B7280'
                      }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: staff.status === 'active' ? '#10B981' : '#9CA3AF' }} />
                        <span>{staff.status.toUpperCase()}</span>
                      </span>
                    </td>

                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      <button
                        className="btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '0.75rem', gap: 4 }}
                        onClick={() => handleOpenTransfer(staff)}
                      >
                        <ArrowRightLeft size={13} color="#0B3C95" />
                        <span>Transfer Territory</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODAL 1: ADD STAFF */}
      {/* ======================================================== */}
      {isAddModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 540, maxHeight: '90vh', overflowY: 'auto', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Add New Internal Staff Member</h3>
              <button className="btn-icon-action" onClick={() => setIsAddModalOpen(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleSaveStaff} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Anand Sharma"
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Mobile Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 98450 12345"
                    value={staffForm.mobile}
                    onChange={(e) => setStaffForm({ ...staffForm, mobile: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="anand@carfrnd.com"
                    value={staffForm.email}
                    onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Role in Hierarchy *</label>
                  <select
                    value={staffForm.role_name}
                    onChange={(e) => setStaffForm({ ...staffForm, role_name: e.target.value })}
                    style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  >
                    {STAFF_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Reporting Manager</label>
                  <select
                    value={staffForm.reporting_manager_id}
                    onChange={(e) => setStaffForm({ ...staffForm, reporting_manager_id: e.target.value })}
                    style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  >
                    <option value="">Direct to Super Admin</option>
                    {staffList.filter(s => s.role_name === 'State Representative').map(s => (
                      <option key={s.id} value={s.id}>{s.name} (State Rep - {s.state})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Assigned State</label>
                  <input
                    type="text"
                    value={staffForm.state}
                    onChange={(e) => setStaffForm({ ...staffForm, state: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Assigned Zone</label>
                  <input
                    type="text"
                    value={staffForm.zone}
                    onChange={(e) => setStaffForm({ ...staffForm, zone: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Pincodes / Territory Scope</label>
                <input
                  type="text"
                  placeholder="560001, 560038, 560095"
                  value={staffForm.pincodes}
                  onChange={(e) => setStaffForm({ ...staffForm, pincodes: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setIsAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save Staff Member</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: TRANSFER STAFF TERRITORY */}
      {/* ======================================================== */}
      {isTransferModalOpen && selectedStaff && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 480, padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ArrowRightLeft size={18} color="#0B3C95" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Transfer Staff: {selectedStaff.name}</h3>
              </div>
              <button className="btn-icon-action" onClick={() => setIsTransferModalOpen(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleTransferSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>New Assigned Zone</label>
                <input
                  type="text"
                  required
                  value={transferForm.zone}
                  onChange={(e) => setTransferForm({ ...transferForm, zone: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>New Assigned State</label>
                <input
                  type="text"
                  required
                  value={transferForm.state}
                  onChange={(e) => setTransferForm({ ...transferForm, state: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Reporting State Representative</label>
                <select
                  value={transferForm.reporting_manager_id}
                  onChange={(e) => setTransferForm({ ...transferForm, reporting_manager_id: e.target.value })}
                  style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                >
                  <option value="">Direct to Super Admin</option>
                  {staffList.filter(s => s.role_name === 'State Representative').map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.state})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setIsTransferModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Confirm Transfer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
