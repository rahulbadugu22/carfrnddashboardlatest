import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Briefcase, 
  Search, 
  Filter, 
  Plus, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Building2, 
  UserCheck, 
  ArrowRight, 
  Eye, 
  MessageSquare, 
  PhoneCall, 
  CalendarCheck, 
  Layers, 
  ShieldAlert, 
  RefreshCw, 
  ChevronRight, 
  Sparkles,
  ExternalLink,
  Check,
  X,
  Store,
  Compass
} from 'lucide-react';
import { API_ENDPOINTS } from '../config/api';
import GeoFilter from './GeoFilter';

export const LEAD_CATEGORIES = [
  'Car Wash',
  'Car Detailing',
  'New Car Dealer',
  'Used Car Dealer',
  'Tyre Shop',
  'Car Accessories',
  'Car Repair / Workshop',
  'Car Service Centre',
  'Body Shop',
  'Denting & Painting',
  'Car Spa',
  'Home-based Car Care',
  'Petrol Pump',
  'Supermarket',
  'Other Automotive Business'
];

export const PIPELINE_STAGES = [
  'New',
  'Assigned',
  'Contact Attempted',
  'Contacted',
  'Interested',
  'Meeting Scheduled',
  'Meeting Completed',
  'Demo / Proposal',
  'Negotiation',
  'Follow-up',
  'Converted / Sale Done',
  'Onboarding',
  'Active',
  'Not Interested',
  'Wrong / Invalid Lead',
  'Lost'
];

export default function LeadDashboardTab() {
  const [leads, setLeads] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'kanban' | 'followups'
  const [followups, setFollowups] = useState([]);

  // Filter States
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [geoStateFilter, setGeoStateFilter] = useState('ALL');
  const [geoZoneFilter, setGeoZoneFilter] = useState('ALL');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
  const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);
  
  const [selectedLead, setSelectedLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [duplicateResult, setDuplicateResult] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  // Forms
  const [leadForm, setLeadForm] = useState({
    business_name: '',
    category: 'Car Wash',
    contact_person: '',
    phone: '',
    email: '',
    address: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    zone: 'Bengaluru South',
    pincode: '',
    assigned_to: '',
    notes: ''
  });

  const [activityForm, setActivityForm] = useState({
    activity_type: 'Call',
    contacted_person: '',
    designation: '',
    outcome: 'Interested',
    notes: '',
    objections: '',
    products_discussed: 'CarFrnd Smart QR Tag Supply & Onboarding',
    next_action: '',
    next_followup_date: ''
  });

  const [convertForm, setConvertForm] = useState({
    branchName: '',
    ownerName: '',
    washBays: 3
  });

  const [dupForm, setDupForm] = useState({
    phone: '',
    business_name: '',
    city: 'Bengaluru'
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Fetch leads and staff from PostgreSQL
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [leadsRes, staffRes, followupsRes] = await Promise.all([
        fetch(API_ENDPOINTS.leads),
        fetch(API_ENDPOINTS.staff),
        fetch(API_ENDPOINTS.leadFollowups)
      ]);

      if (leadsRes.ok) {
        const lData = await leadsRes.json();
        setLeads(lData.leads || []);
      }
      if (staffRes.ok) {
        const sData = await staffRes.json();
        setStaffList(sData.staff || []);
      }
      if (followupsRes.ok) {
        const fData = await followupsRes.json();
        setFollowups(fData.followups || []);
      }
    } catch (err) {
      console.error('Failed to fetch CRM records:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    return leads.filter(l => {
      const sTerm = search.toLowerCase();
      const matchesSearch = 
        !sTerm || 
        (l.business_name && l.business_name.toLowerCase().includes(sTerm)) ||
        (l.phone && l.phone.includes(sTerm)) ||
        (l.contact_person && l.contact_person.toLowerCase().includes(sTerm)) ||
        (l.lead_id && l.lead_id.toLowerCase().includes(sTerm));

      const matchesCat = categoryFilter === 'ALL' || l.category === categoryFilter;
      const matchesStatus = statusFilter === 'ALL' || l.pipeline_status === statusFilter;
      const matchesState = geoStateFilter === 'ALL' || l.state === geoStateFilter;
      const matchesZone = geoZoneFilter === 'ALL' || l.city === geoZoneFilter;

      return matchesSearch && matchesCat && matchesStatus && matchesState && matchesZone;
    });
  }, [leads, search, categoryFilter, statusFilter, geoStateFilter, geoZoneFilter]);

  // Open Lead Add
  const handleOpenAddLead = () => {
    setLeadForm({
      business_name: '',
      category: 'Car Wash',
      contact_person: '',
      phone: '',
      email: '',
      address: '',
      city: 'Bengaluru',
      state: 'Karnataka',
      zone: 'Bengaluru South',
      pincode: '',
      assigned_to: staffList[0]?.id || '',
      notes: ''
    });
    setIsAddModalOpen(true);
  };

  // Submit Lead Add
  const handleSaveLead = async (e) => {
    e.preventDefault();
    if (!leadForm.business_name) {
      alert('Business Name is required.');
      return;
    }

    try {
      const res = await fetch(API_ENDPOINTS.leads, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(leadForm)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || 'Failed to add lead.');
        return;
      }

      showToast(`Lead created: ${data.lead.lead_id} - ${data.lead.business_name}`);
      setIsAddModalOpen(false);
      fetchData();
    } catch (err) {
      console.error('Error saving lead:', err);
    }
  };

  // Check Duplicate Action
  const handleCheckDuplicate = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(API_ENDPOINTS.checkDuplicateLead, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dupForm)
      });
      const data = await res.json();
      setDuplicateResult(data);
    } catch (err) {
      console.error('Deduplication check error:', err);
    }
  };

  // Open Activity Modal
  const handleOpenActivityModal = async (lead) => {
    setSelectedLead(lead);
    setActivityForm({
      activity_type: 'Call',
      contacted_person: lead.contact_person || '',
      designation: 'Owner / Manager',
      outcome: 'Interested',
      notes: '',
      objections: '',
      products_discussed: 'CarFrnd Smart QR Tag Supply & Onboarding',
      next_action: 'Meeting Scheduled',
      next_followup_date: ''
    });

    try {
      const res = await fetch(API_ENDPOINTS.leadActivities(lead.id));
      if (res.ok) {
        const data = await res.json();
        setActivities(data.activities || []);
      }
    } catch (err) {
      console.error('Error loading activities:', err);
    }
    setIsActivityModalOpen(true);
  };

  // Submit Activity
  const handleSaveActivity = async (e) => {
    e.preventDefault();
    if (!selectedLead) return;

    try {
      const res = await fetch(API_ENDPOINTS.leadActivities(selectedLead.id), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activityForm)
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Activity logged for ${selectedLead.business_name}`);
        // If outcome suggested status update
        if (activityForm.outcome === 'Interested') {
          await fetch(API_ENDPOINTS.leadById(selectedLead.id), {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pipeline_status: 'Interested' })
          });
        }
        setIsActivityModalOpen(false);
        fetchData();
      }
    } catch (err) {
      console.error('Error saving activity:', err);
    }
  };

  // Open Convert Modal
  const handleOpenConvertModal = (lead) => {
    setSelectedLead(lead);
    setConvertForm({
      branchName: `${lead.business_name} - Main Branch`,
      ownerName: lead.contact_person || 'Business Owner',
      washBays: 3
    });
    setIsConvertModalOpen(true);
  };

  // Submit Convert Prospect to Business
  const handleConvertLead = async (e) => {
    e.preventDefault();
    if (!selectedLead) return;

    try {
      const res = await fetch(API_ENDPOINTS.convertLead(selectedLead.id), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(convertForm)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.error || 'Conversion failed.');
        return;
      }

      showToast(`🎉 Converted! Created Business: ${data.business.business_code} and Branch: ${data.branch.branch_code}`);
      setIsConvertModalOpen(false);
      fetchData();
    } catch (err) {
      console.error('Error converting prospect:', err);
    }
  };

  // Quick Stage Update
  const handleStageChange = async (leadId, newStage) => {
    try {
      await fetch(API_ENDPOINTS.leadById(leadId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pipeline_status: newStage })
      });
      fetchData();
    } catch (err) {
      console.error('Stage update error:', err);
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

      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Field Lead CRM & Onboarding Pipeline</h1>
          <p className="page-subtitle">
            Capture prospective auto partners, assign field representatives, log physical visits, prevent duplicate businesses, and convert leads into verified branches.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button 
            className="btn-secondary" 
            onClick={() => setIsDuplicateModalOpen(true)}
            title="Deduplication Check"
          >
            <ShieldAlert size={16} color="#0B3C95" />
            <span>Check Duplicate</span>
          </button>
          <button 
            className="btn-secondary" 
            onClick={fetchData} 
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'spin-animation' : ''} />
            <span>Refresh</span>
          </button>
          <button 
            className="btn-primary" 
            onClick={handleOpenAddLead}
          >
            <Plus size={16} />
            <span>Capture New Lead</span>
          </button>
        </div>
      </div>

      {/* Top KPI Cards (Side-by-side) */}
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
                Total Leads
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                {leads.length}
              </div>
            </div>
            <div className="stat-icon-wrap blue" style={{ width: 40, height: 40, borderRadius: 10, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Briefcase size={22} color="#0B3C95" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 700, marginTop: 10 }}>
            {leads.filter(l => l.pipeline_status !== 'Lost' && l.pipeline_status !== 'Not Interested').length} Active Opportunities
          </div>
        </div>

        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                In Negotiation / Demo
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                {leads.filter(l => ['Interested', 'Meeting Scheduled', 'Meeting Completed', 'Demo / Proposal', 'Negotiation', 'Follow-up'].includes(l.pipeline_status)).length}
              </div>
            </div>
            <div className="stat-icon-wrap amber" style={{ width: 40, height: 40, borderRadius: 10, background: '#FFFBEB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={22} color="#F59E0B" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 10 }}>
            High-intent field prospects
          </div>
        </div>

        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                Converted Businesses
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#059669', marginTop: 4 }}>
                {leads.filter(l => ['Converted / Sale Done', 'Onboarding', 'Active'].includes(l.pipeline_status)).length}
              </div>
            </div>
            <div className="stat-icon-wrap green" style={{ width: 40, height: 40, borderRadius: 10, background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={22} color="#10B981" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 700, marginTop: 10 }}>
            Transferred to Business Hub
          </div>
        </div>

        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                Pending Follow-ups
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                {followups.filter(f => f.status === 'pending').length}
              </div>
            </div>
            <div className="stat-icon-wrap magenta" style={{ width: 40, height: 40, borderRadius: 10, background: '#FDF2F8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CalendarCheck size={22} color="#FF2B85" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 10 }}>
            Scheduled rep call & visits
          </div>
        </div>
      </div>

      {/* Main Sub Navigation & Filter Bar */}
      <div className="dashboard-card" style={{ padding: '14px 18px', marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          
          {/* View Toggles */}
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className={`filter-tab-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              style={{ padding: '6px 14px', fontSize: '0.82rem' }}
            >
              List View ({filteredLeads.length})
            </button>
            <button
              className={`filter-tab-btn ${viewMode === 'kanban' ? 'active' : ''}`}
              onClick={() => setViewMode('kanban')}
              style={{ padding: '6px 14px', fontSize: '0.82rem' }}
            >
              Pipeline Kanban
            </button>
            <button
              className={`filter-tab-btn ${viewMode === 'followups' ? 'active' : ''}`}
              onClick={() => setViewMode('followups')}
              style={{ padding: '6px 14px', fontSize: '0.82rem' }}
            >
              Follow-ups ({followups.filter(f => f.status === 'pending').length})
            </button>
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: 220 }}>
              <Search size={15} color="#94A3B8" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="text"
                placeholder="Search business or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '7px 10px 7px 32px',
                  borderRadius: 8,
                  border: '1px solid #CBD5E1',
                  fontSize: '0.82rem',
                  outline: 'none'
                }}
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem', fontWeight: 600, background: '#FFF' }}
            >
              <option value="ALL">All Categories</option>
              {LEAD_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem', fontWeight: 600, background: '#FFF' }}
            >
              <option value="ALL">All Pipeline Stages</option>
              {PIPELINE_STAGES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <GeoFilter 
              selectedState={geoStateFilter}
              onStateChange={setGeoStateFilter}
              selectedZone={geoZoneFilter}
              onZoneChange={setGeoZoneFilter}
              data={leads}
              zoneLabel="City"
              zoneField="city"
            />
          </div>
        </div>
      </div>

      {/* VIEW 1: DETAILED TABLE */}
      {viewMode === 'table' && (
        <div className="dashboard-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Lead / Business</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Category & Zone</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Contact</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Assigned Rep</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Stage</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
                      No leads match your filter parameters.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map(lead => {
                    const isConverted = ['Converted / Sale Done', 'Onboarding', 'Active'].includes(lead.pipeline_status);

                    return (
                      <tr 
                        key={lead.id}
                        style={{ borderBottom: '1px solid #F1F5F9', transition: 'background 0.15s' }}
                        onMouseEnter={(e) => e.currentTarget.style.background = '#F8FAFC'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A' }}>
                            {lead.business_name}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#64748B', display: 'flex', gap: 6, alignItems: 'center', marginTop: 2 }}>
                            <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0B3C95' }}>{lead.lead_id}</span>
                            <span>•</span>
                            <span>{new Date(lead.created_at).toLocaleDateString('en-IN')}</span>
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F172A' }}>{lead.category}</span>
                          <div style={{ fontSize: '0.74rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                            <MapPin size={11} color="#94A3B8" />
                            <span>{lead.zone || lead.city}</span>
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0F172A' }}>
                            {lead.contact_person || 'Owner'}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                            <Phone size={11} color="#64748B" />
                            <span>{lead.phone || 'No phone'}</span>
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                            {lead.assigned_to_name || 'Unassigned'}
                          </div>
                          <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>{lead.assigned_to_role || 'Field Lead'}</span>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <select
                            value={lead.pipeline_status}
                            onChange={(e) => handleStageChange(lead.id, e.target.value)}
                            style={{
                              padding: '4px 8px',
                              borderRadius: 6,
                              fontSize: '0.75rem',
                              fontWeight: 800,
                              background: isConverted ? '#ECFDF5' : '#EEF2FF',
                              color: isConverted ? '#065F46' : '#0B3C95',
                              border: isConverted ? '1px solid #A7F3D0' : '1px solid #C7D2FE',
                              cursor: 'pointer'
                            }}
                          >
                            {PIPELINE_STAGES.map(s => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>

                        <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            <button
                              className="btn-secondary"
                              style={{ padding: '4px 8px', fontSize: '0.75rem', gap: 4 }}
                              onClick={() => handleOpenActivityModal(lead)}
                              title="Log Call, Physical Visit, or Meeting"
                            >
                              <MessageSquare size={13} color="#0B3C95" />
                              <span>Log Activity ({lead.activities_count || 0})</span>
                            </button>

                            {!isConverted ? (
                              <button
                                className="btn-primary"
                                style={{ padding: '4px 10px', fontSize: '0.75rem', gap: 4 }}
                                onClick={() => handleOpenConvertModal(lead)}
                                title="Convert Lead to verified Business and Branch"
                              >
                                <Store size={13} />
                                <span>Convert</span>
                              </button>
                            ) : (
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#059669', background: '#ECFDF5', padding: '4px 8px', borderRadius: 4 }}>
                                Onboarded
                              </span>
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
      )}

      {/* VIEW 2: PIPELINE KANBAN */}
      {viewMode === 'kanban' && (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', 
          gap: 14, 
          overflowX: 'auto', 
          paddingBottom: 16 
        }}>
          {['New', 'Contacted', 'Meeting Scheduled', 'Negotiation', 'Converted / Sale Done', 'Active'].map(stage => {
            const stageLeads = filteredLeads.filter(l => l.pipeline_status === stage);

            return (
              <div 
                key={stage}
                style={{
                  background: '#F8FAFC',
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  minHeight: 350
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', paddingBottom: 8 }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>{stage}</span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, background: '#FFFFFF', padding: '2px 8px', borderRadius: 12, border: '1px solid #CBD5E1' }}>
                    {stageLeads.length}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                  {stageLeads.map(lead => (
                    <div
                      key={lead.id}
                      style={{
                        background: '#FFFFFF',
                        borderRadius: 8,
                        border: '1px solid #E2E8F0',
                        padding: '10px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                      }}
                    >
                      <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0F172A', marginBottom: 3 }}>
                        {lead.business_name}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B', marginBottom: 6 }}>
                        {lead.category} • {lead.zone}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #F1F5F9', paddingTop: 6 }}>
                        <span style={{ fontSize: '0.7rem', color: '#0B3C95', fontWeight: 700 }}>
                          {lead.assigned_to_name || 'Unassigned'}
                        </span>
                        <button
                          style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748B' }}
                          onClick={() => handleOpenActivityModal(lead)}
                        >
                          <MessageSquare size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 3: FOLLOW-UPS LIST */}
      {viewMode === 'followups' && (
        <div className="dashboard-card" style={{ padding: '20px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', marginBottom: 14 }}>
            Scheduled Representative Follow-ups & Reminders
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {followups.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', color: '#64748B' }}>
                No follow-ups recorded yet. Log an activity on a lead to schedule a follow-up.
              </div>
            ) : (
              followups.map(f => (
                <div 
                  key={f.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    borderRadius: 8,
                    background: f.status === 'completed' ? '#F8FAFC' : '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderLeft: f.status === 'pending' ? '4px solid #F59E0B' : '4px solid #10B981'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0F172A' }}>
                      {f.business_name} ({f.category})
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 2 }}>
                      Reason: <strong>{f.reason}</strong> — {f.notes}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#0B3C95', fontWeight: 700, marginTop: 4 }}>
                      Scheduled: {new Date(f.scheduled_at).toLocaleString('en-IN')}
                    </div>
                  </div>
                  {f.status === 'pending' && (
                    <button
                      className="btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                      onClick={async () => {
                        await fetch(API_ENDPOINTS.completeFollowup(f.id), { method: 'PATCH' });
                        fetchData();
                      }}
                    >
                      <Check size={13} />
                      <span>Mark Done</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: ADD NEW LEAD */}
      {/* ======================================================== */}
      {isAddModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 540, maxHeight: '90vh', overflowY: 'auto', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Capture Prospect Lead</h3>
              <button className="btn-icon-action" onClick={() => setIsAddModalOpen(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleSaveLead} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Business Legal / Display Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CleanWheel Detailing Studio"
                  value={leadForm.business_name}
                  onChange={(e) => setLeadForm({ ...leadForm, business_name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Category *</label>
                  <select
                    required
                    value={leadForm.category}
                    onChange={(e) => setLeadForm({ ...leadForm, category: e.target.value })}
                    style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  >
                    {LEAD_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Assign Representative</label>
                  <select
                    required
                    value={leadForm.assigned_to}
                    onChange={(e) => setLeadForm({ ...leadForm, assigned_to: e.target.value })}
                    style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  >
                    <option value="">-- Select Field Rep --</option>
                    {staffList.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.zone})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Contact Person</label>
                  <input
                    type="text"
                    required
                    placeholder="Owner / Manager"
                    value={leadForm.contact_person}
                    onChange={(e) => setLeadForm({ ...leadForm, contact_person: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Mobile Number</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 98765 43210"
                    value={leadForm.phone}
                    onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Physical Address / Landmark</label>
                <input
                  type="text"
                  required
                  placeholder="Street, Main Road, Area"
                  value={leadForm.address}
                  onChange={(e) => setLeadForm({ ...leadForm, address: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Zone</label>
                  <input
                    type="text"
                    required
                    value={leadForm.zone}
                    onChange={(e) => setLeadForm({ ...leadForm, zone: e.target.value })}
                    style={{ width: '100%', padding: '7px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>City</label>
                  <input
                    type="text"
                    required
                    value={leadForm.city}
                    onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
                    style={{ width: '100%', padding: '7px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Pincode</label>
                  <input
                    type="text"
                    required
                    value={leadForm.pincode}
                    onChange={(e) => setLeadForm({ ...leadForm, pincode: e.target.value })}
                    style={{ width: '100%', padding: '7px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.8rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setIsAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save Lead</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: DEDUPLICATION CHECKER */}
      {/* ======================================================== */}
      {isDuplicateModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 480, padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldAlert size={18} color="#0B3C95" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Lead Deduplication Check</h3>
              </div>
              <button className="btn-icon-action" onClick={() => { setIsDuplicateModalOpen(false); setDuplicateResult(null); }}><X size={18} /></button>
            </div>
            
            <form onSubmit={handleCheckDuplicate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Phone Number</label>
                <input
                  type="text"
                  placeholder="+91 9876543201"
                  value={dupForm.phone}
                  onChange={(e) => setDupForm({ ...dupForm, phone: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Business Name</label>
                <input
                  type="text"
                  placeholder="e.g. Apex Auto Detailing"
                  value={dupForm.business_name}
                  onChange={(e) => setDupForm({ ...dupForm, business_name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <button type="submit" className="btn-primary" style={{ marginTop: 6 }}>
                Run Deduplication Search
              </button>
            </form>

            {/* Results */}
            {duplicateResult && (
              <div style={{ marginTop: 16, padding: '12px', borderRadius: 8, background: duplicateResult.isDuplicate ? '#FEF2F2' : '#F0FDF4', border: duplicateResult.isDuplicate ? '1px solid #FCA5A5' : '1px solid #86EFAC' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: duplicateResult.isDuplicate ? '#991B1B' : '#166534', marginBottom: 6 }}>
                  {duplicateResult.isDuplicate ? '⚠️ Possible Duplicate Found!' : '✅ No Duplicate Found. Safe to record.'}
                </div>
                {duplicateResult.isDuplicate && (
                  <div>
                    {duplicateResult.matches.map((m, idx) => (
                      <div key={idx} style={{ fontSize: '0.78rem', color: '#7F1D1D', marginTop: 4 }}>
                        • {m.reason} ({m.records?.map(r => `${r.business_name} [${r.lead_id}]`).join(', ')})
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: ACTIVITY LOGGER & HISTORY */}
      {/* ======================================================== */}
      {isActivityModalOpen && selectedLead && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid #E2E8F0', paddingBottom: 10 }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  Field Activity: {selectedLead.business_name}
                </h3>
                <span style={{ fontSize: '0.76rem', color: '#64748B' }}>Log physical visit, call attempt, or meeting outcomes.</span>
              </div>
              <button className="btn-icon-action" onClick={() => setIsActivityModalOpen(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleSaveActivity} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Activity Type</label>
                  <select
                    required
                    value={activityForm.activity_type}
                    onChange={(e) => setActivityForm({ ...activityForm, activity_type: e.target.value })}
                    style={{ width: '100%', padding: '7px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                  >
                    <option value="Call">Phone Call</option>
                    <option value="Visit">Shop Visit</option>
                    <option value="Meeting">Formal Meeting</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Contacted Person</label>
                  <input
                    type="text"
                    required
                    value={activityForm.contacted_person}
                    onChange={(e) => setActivityForm({ ...activityForm, contacted_person: e.target.value })}
                    style={{ width: '100%', padding: '7px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Outcome</label>
                  <select
                    required
                    value={activityForm.outcome}
                    onChange={(e) => setActivityForm({ ...activityForm, outcome: e.target.value })}
                    style={{ width: '100%', padding: '7px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                  >
                    <option value="Interested">Interested / Positive</option>
                    <option value="Meeting Scheduled">Meeting Scheduled</option>
                    <option value="Negotiation">Negotiation</option>
                    <option value="Not Interested">Not Interested</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Discussion Notes</label>
                <textarea
                  required
                  rows={2}
                  placeholder="Notes from call or shop visit..."
                  value={activityForm.notes}
                  onChange={(e) => setActivityForm({ ...activityForm, notes: e.target.value })}
                  style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Next Action Plan</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bring starter kit demo"
                    value={activityForm.next_action}
                    onChange={(e) => setActivityForm({ ...activityForm, next_action: e.target.value })}
                    style={{ width: '100%', padding: '7px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Next Follow-up Timestamp</label>
                  <input
                    type="datetime-local"
                    required
                    value={activityForm.next_followup_date}
                    onChange={(e) => setActivityForm({ ...activityForm, next_followup_date: e.target.value })}
                    style={{ width: '100%', padding: '7px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary" style={{ alignSelf: 'flex-end', marginTop: 4 }}>
                Log Activity Entry
              </button>
            </form>

            {/* Historical Activities List */}
            <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: 14 }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A', marginBottom: 10 }}>Activity Audit Trail ({activities.length})</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 200, overflowY: 'auto' }}>
                {activities.length === 0 ? (
                  <div style={{ fontSize: '0.78rem', color: '#94A3B8' }}>No prior activity recorded.</div>
                ) : (
                  activities.map(a => (
                    <div key={a.id} style={{ background: '#F8FAFC', padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: '0.78rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: '#0F172A' }}>
                        <span>{a.activity_type}: {a.outcome}</span>
                        <span style={{ color: '#94A3B8', fontWeight: 500 }}>{new Date(a.created_at).toLocaleString('en-IN')}</span>
                      </div>
                      <div style={{ color: '#64748B', marginTop: 2 }}>{a.notes || 'No comments'}</div>
                      <div style={{ color: '#0B3C95', fontWeight: 700, marginTop: 4 }}>Logged by: {a.logged_by_name}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 4: 1-CLICK PROSPECT CONVERSION */}
      {/* ======================================================== */}
      {isConvertModalOpen && selectedLead && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 500, padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Store size={20} color="#059669" />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Convert to Business & Branch</h3>
              </div>
              <button className="btn-icon-action" onClick={() => setIsConvertModalOpen(false)}><X size={18} /></button>
            </div>

            <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: 14, lineHeight: 1.4 }}>
              This will create an official <strong>Business Account</strong> and <strong>First Branch Outlet</strong> in PostgreSQL, and automatically compute a <strong>₹500 Zone Representative Onboarding Incentive</strong> for the assigned staff member.
            </p>

            <form onSubmit={handleConvertLead} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Primary Branch Name</label>
                <input
                  type="text"
                  required
                  value={convertForm.branchName}
                  onChange={(e) => setConvertForm({ ...convertForm, branchName: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Owner Name (Authorized Contact)</label>
                <input
                  type="text"
                  required
                  value={convertForm.ownerName}
                  onChange={(e) => setConvertForm({ ...convertForm, ownerName: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Wash Bays / Capacity Available</label>
                <input
                  type="number"
                  required
                  min="1"
                  max="20"
                  value={convertForm.washBays}
                  onChange={(e) => setConvertForm({ ...convertForm, washBays: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setIsConvertModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary" style={{ background: '#059669', borderColor: '#059669' }}>
                  <Check size={15} />
                  <span>Confirm Onboarding Conversion</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
