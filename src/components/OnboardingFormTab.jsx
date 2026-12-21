import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Plus, Eye, X, Check, Upload, FileText,
  Phone, Mail, User, Building2, CreditCard,
  Camera, Shield, Globe, MapPin, Store, ShoppingBag,
  Users, Clock, CheckCircle, XCircle, AlertCircle,
  BadgeCheck, Copy, Search, ChevronDown, ChevronUp
} from 'lucide-react';
import { API_ENDPOINTS, getAuthHeaders } from '../config/api';

// ─── Shared Config ────────────────────────────────────────────────────────────
const TYPE_CONFIG = {
  state_rep: { label: 'State Representative', color: '#FF2B85', bg: '#FFF0F6', border: '#FFD6E8', icon: Users,       hired_by: 'Super Admin (Direct)' },
  zone_rep:  { label: 'Zone Representative',  color: '#6366F1', bg: '#EEF2FF', border: '#C7D2FE', icon: MapPin,      hired_by: 'State Representative' },
  vendor:    { label: 'Vendor',               color: '#F59E0B', bg: '#FFFBEB', border: '#FDE68A', icon: Store,       hired_by: 'Zone Representative' },
  dealer:    { label: 'Dealer',               color: '#10B981', bg: '#ECFDF5', border: '#A7F3D0', icon: ShoppingBag, hired_by: 'State Representative (Direct)' }
};

const STATUS_CONFIG = {
  pending:      { label: 'Pending Review', color: '#F59E0B', bg: '#FFFBEB', border: '#FDE68A', icon: Clock },
  under_review: { label: 'Under Review',   color: '#6366F1', bg: '#EEF2FF', border: '#C7D2FE', icon: Eye },
  approved:     { label: 'Active',         color: '#10B981', bg: '#ECFDF5', border: '#A7F3D0', icon: CheckCircle },
  rejected:     { label: 'Rejected',       color: '#EF4444', bg: '#FEF2F2', border: '#FECACA', icon: XCircle }
};

const STATES = ['Karnataka','Maharashtra','Kerala','Telangana','Tamil Nadu','Delhi','Gujarat','Rajasthan','UP','MP','West Bengal'];
const SHOP_TYPES = ['Service Centre','Car Wash','Fuel Station','Tyre Shop','Car Dealership','Spare Parts','Detailing Studio','Insurance Agent','Petrol Bunk','Other'];

const inputStyle = {
  width: '100%', padding: '10px 12px', borderRadius: 8,
  border: '1.5px solid #E2E8F0', fontSize: '0.84rem',
  color: '#0F172A', outline: 'none', fontFamily: 'inherit', background: '#FAFAFA'
};

// ─── Operational submitted applications (per role) ───────────────────────────
const MOCK_SUBMITTED = {
  zone_rep: [],
  vendor: [],
  dealer: []
};

// ─── Shared helpers ───────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 20, background: cfg.bg, border: `1px solid ${cfg.border}`, color: cfg.color, fontSize: '0.74rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
      <Icon size={12} /> {cfg.label}
    </span>
  );
}

function SectionHeader({ title }) {
  return (
    <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10, paddingBottom: 6, borderBottom: '1px solid #F1F5F9' }}>
      {title}
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: 5 }}>{label}</label>
      {children}
    </div>
  );
}

function FileUploadField({ label, fieldKey, value, onChange }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: 5 }}>{label}</label>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 8, border: `1.5px dashed ${value ? '#10B981' : '#E2E8F0'}`, background: value ? '#ECFDF5' : '#FAFAFA', cursor: 'pointer', transition: 'all 0.2s' }}>
        <Upload size={14} color={value ? '#10B981' : '#94A3B8'} />
        <span style={{ fontSize: '0.78rem', color: value ? '#065F46' : '#94A3B8', fontWeight: 600 }}>
          {value ? `\u2713 ${value}` : 'Click to upload'}
        </span>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => { const f = e.target.files?.[0]; if (f) onChange(fieldKey, f.name); }} style={{ display: 'none' }} />
      </label>
    </div>
  );
}

// ─── Onboard Form Modal ───────────────────────────────────────────────────────
function OnboardFormModal({ type, onClose, onSubmit }) {
  const cfg = TYPE_CONFIG[type];
  const Icon = cfg.icon;
  const needsBusiness = type === 'vendor' || type === 'dealer';

  const [form, setForm] = useState({
    applicantName: '', email: '', phone: '', city: '', state: '', zone: '',
    aadhaar: '', pan: '', businessName: '', gst: '', shopType: '', experience: '',
    bankAccount: '', ifsc: '',
    photo: null, aadhaarDoc: null, panDoc: null, addressProof: null, gstDoc: null, shopPhoto: null
  });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const handleFile = (key, name) => set(key, name);

  const handleSubmit = e => {
    e.preventDefault();
    onSubmit({ ...form, type, id: 'APP-' + Date.now(), status: 'pending', submittedDate: new Date().toISOString().split('T')[0] });
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={onClose}>
      <div style={{ width: '100%', maxWidth: 700, maxHeight: '90vh', background: '#FFF', borderRadius: 20, boxShadow: '0 32px 64px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ padding: '20px 28px 16px', background: `linear-gradient(135deg,${cfg.color}12 0%,#FFF 100%)`, borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: cfg.bg, border: `1.5px solid ${cfg.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: cfg.color }}>
              <Icon size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Onboard {cfg.label}</h2>
              <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0' }}>Hired by: {cfg.hired_by}</p>
            </div>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: '50%', border: 'none', background: '#F1F5F9', color: '#64748B', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
          <SectionHeader title="Personal Information" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
            <FormField label="Full Name *"><input value={form.applicantName} onChange={e => set('applicantName', e.target.value)} placeholder="Enter full name" required style={inputStyle} /></FormField>
            <FormField label="Phone Number *"><input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 XXXXX XXXXX" required style={inputStyle} /></FormField>
            <FormField label="Email Address *"><input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="email@example.com" required style={inputStyle} /></FormField>
            <FormField label="Experience"><input value={form.experience} onChange={e => set('experience', e.target.value)} placeholder="e.g. 3 years field sales" style={inputStyle} /></FormField>
          </div>

          <SectionHeader title="Location" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
            <FormField label="State *"><select value={form.state} onChange={e => set('state', e.target.value)} required style={inputStyle}><option value="">Select State</option>{STATES.map(s => <option key={s} value={s}>{s}</option>)}</select></FormField>
            <FormField label="City *"><input value={form.city} onChange={e => set('city', e.target.value)} placeholder="City name" required style={inputStyle} /></FormField>
            <FormField label="Zone / Area"><input value={form.zone} onChange={e => set('zone', e.target.value)} placeholder="e.g. North Bengaluru" style={inputStyle} /></FormField>
          </div>

          {needsBusiness && (
            <>
              <SectionHeader title="Business Information" />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
                <FormField label="Business Name *"><input value={form.businessName} onChange={e => set('businessName', e.target.value)} placeholder="Registered name" required style={inputStyle} /></FormField>
                <FormField label="Shop Type"><select value={form.shopType} onChange={e => set('shopType', e.target.value)} style={inputStyle}><option value="">Select Type</option>{SHOP_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select></FormField>
                <FormField label="GST Number"><input value={form.gst} onChange={e => set('gst', e.target.value)} placeholder="e.g. 29ABCDE1234F1Z5" style={inputStyle} /></FormField>
              </div>
            </>
          )}

          <SectionHeader title="KYC Details" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
            <FormField label="Aadhaar Number *"><input value={form.aadhaar} onChange={e => set('aadhaar', e.target.value)} placeholder="XXXX XXXX XXXX" required style={inputStyle} /></FormField>
            <FormField label="PAN Number *"><input value={form.pan} onChange={e => set('pan', e.target.value)} placeholder="ABCDE1234F" required style={inputStyle} /></FormField>
          </div>

          <SectionHeader title="Document Uploads" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
            <FileUploadField label="Applicant Photo *" fieldKey="photo" value={form.photo} onChange={handleFile} />
            <FileUploadField label="Aadhaar Card *" fieldKey="aadhaarDoc" value={form.aadhaarDoc} onChange={handleFile} />
            <FileUploadField label="PAN Card *" fieldKey="panDoc" value={form.panDoc} onChange={handleFile} />
            <FileUploadField label="Address Proof *" fieldKey="addressProof" value={form.addressProof} onChange={handleFile} />
            {needsBusiness && (
              <>
                <FileUploadField label="GST Certificate" fieldKey="gstDoc" value={form.gstDoc} onChange={handleFile} />
                <FileUploadField label="Shop / Outlet Photo" fieldKey="shopPhoto" value={form.shopPhoto} onChange={handleFile} />
              </>
            )}
          </div>

          <SectionHeader title="Bank Account Details" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 24 }}>
            <FormField label="Bank Account Number *"><input value={form.bankAccount} onChange={e => set('bankAccount', e.target.value)} placeholder="Account number" required style={inputStyle} /></FormField>
            <FormField label="IFSC Code *"><input value={form.ifsc} onChange={e => set('ifsc', e.target.value)} placeholder="e.g. HDFC0001234" required style={inputStyle} /></FormField>
          </div>

          <button type="submit" style={{ width: '100%', padding: '14px', borderRadius: 12, border: 'none', background: `linear-gradient(135deg,${cfg.color} 0%,${cfg.color}CC 100%)`, color: '#FFF', fontWeight: 800, fontSize: '0.95rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: `0 8px 20px ${cfg.color}40` }}>
            <Plus size={18} /> Submit Application to Super Admin
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Application Row Card ─────────────────────────────────────────────────────
function AppCard({ app }) {
  const cfg = TYPE_CONFIG[app.type] || TYPE_CONFIG.vendor;
  const Icon = cfg.icon;
  const sCfg = STATUS_CONFIG[app.status] || STATUS_CONFIG.pending;

  return (
    <div style={{ background: '#FFF', borderRadius: 14, border: '1px solid #E2E8F0', padding: '16px 20px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ width: 42, height: 42, borderRadius: 10, background: cfg.bg, border: `1.5px solid ${cfg.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: cfg.color, flexShrink: 0 }}>
        <Icon size={18} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.9rem', marginBottom: 2 }}>{app.applicantName}</div>
        <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{app.email} &middot; {app.city}, {app.state}</div>
        {app.businessName && <div style={{ fontSize: '0.74rem', color: '#94A3B8', marginTop: 2 }}>{app.businessName} {app.shopType && `(${app.shopType})`}</div>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
        <StatusBadge status={app.status} />
        <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Submitted: {app.submittedDate}</span>
      </div>
      {app.status === 'rejected' && app.reviewNote && (
        <div style={{ position: 'absolute' }} title={`Rejected: ${app.reviewNote}`} />
      )}
    </div>
  );
}

// ─── Main OnboardingFormTab ───────────────────────────────────────────────────
// type: 'zone_rep' | 'vendor' | 'dealer'
export default function OnboardingFormTab({ type }) {
  const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.vendor;
  const Icon = cfg.icon;

  const [applications, setApplications] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const loadApplications = useCallback(async () => {
    try {
      const res = await fetch(`${API_ENDPOINTS.onboarding}?type=${encodeURIComponent(type)}`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setApplications((data.applications || []).map(a => ({
          ...a,
          submittedDate: a.submittedAt ? new Date(a.submittedAt).toISOString().split('T')[0] : '',
          reviewNote: a.reviewerNotes || ''
        })));
      }
    } catch (err) {
      console.error('Failed to load onboarding applications:', err);
    }
  }, [type]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const filtered = useMemo(() => applications.filter(a => {
    if (filterStatus !== 'all' && a.status !== filterStatus) return false;
    if (search) {
      const q = search.toLowerCase();
      return a.applicantName.toLowerCase().includes(q) || a.city.toLowerCase().includes(q) || a.email.toLowerCase().includes(q);
    }
    return true;
  }), [applications, filterStatus, search]);

  const counts = useMemo(() => ({
    total: applications.length,
    pending: applications.filter(a => a.status === 'pending').length,
    under_review: applications.filter(a => a.status === 'under_review').length,
    approved: applications.filter(a => a.status === 'approved').length,
    rejected: applications.filter(a => a.status === 'rejected').length,
  }), [applications]);

  const handleSubmit = async (newApp) => {
    try {
      const res = await fetch(API_ENDPOINTS.onboarding, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ ...newApp, type }),
      });
      const data = await res.json();
      if (res.ok && data.application) {
        await loadApplications();
        setShowForm(false);
      }
    } catch (err) {
      console.error('Onboarding submit error:', err);
    }
  };

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: cfg.bg, border: `2px solid ${cfg.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: cfg.color }}>
            <Icon size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0F172A', margin: '0 0 4px' }}>
              Onboard {cfg.label}
            </h1>
            <p style={{ fontSize: '0.84rem', color: '#64748B', margin: 0 }}>
              Submit applications to Super Admin for review and approval
            </p>
          </div>
        </div>
        <button onClick={() => setShowForm(true)} style={{
          padding: '12px 22px', borderRadius: 12, border: 'none',
          background: `linear-gradient(135deg,${cfg.color} 0%,${cfg.color}CC 100%)`,
          color: '#FFF', fontWeight: 800, fontSize: '0.88rem', cursor: 'pointer',
          display: 'flex', alignItems: 'center', gap: 8,
          boxShadow: `0 6px 16px ${cfg.color}40`
        }}>
          <Plus size={16} /> New {cfg.label} Application
        </button>
      </div>

      {/* Info callout — how it works */}
      <div style={{ padding: '14px 18px', borderRadius: 12, background: 'linear-gradient(135deg,rgba(255,43,133,0.05) 0%,rgba(99,102,241,0.04) 100%)', border: '1px solid #FFD6E8', display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 28 }}>
        <AlertCircle size={15} color="#FF2B85" style={{ marginTop: 2, flexShrink: 0 }} />
        <div style={{ fontSize: '0.8rem', color: '#475569', lineHeight: 1.6 }}>
          <strong style={{ color: '#FF2B85' }}>How it works:</strong> You fill the application form below → it goes to <strong>Super Admin for review</strong> → Super Admin approves and generates dashboard credentials → credentials are shared with the approved member. You can track status of your submissions here.
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'Total',        value: counts.total,        color: '#6366F1', bg: '#EEF2FF', border: '#C7D2FE', icon: FileText },
          { label: 'Pending',      value: counts.pending,      color: '#F59E0B', bg: '#FFFBEB', border: '#FDE68A', icon: Clock },
          { label: 'Under Review', value: counts.under_review, color: '#0EA5E9', bg: '#F0F9FF', border: '#BAE6FD', icon: Eye },
          { label: 'Active',       value: counts.approved,     color: '#10B981', bg: '#ECFDF5', border: '#A7F3D0', icon: CheckCircle },
          { label: 'Rejected',     value: counts.rejected,     color: '#EF4444', bg: '#FEF2F2', border: '#FECACA', icon: XCircle }
        ].map(s => {
          const SIcon = s.icon;
          return (
            <div key={s.label} style={{ background: '#FFF', borderRadius: 12, border: '1px solid #E2E8F0', padding: '16px', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
              <div style={{ width: 34, height: 34, borderRadius: 8, background: s.bg, border: `1px solid ${s.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color, marginBottom: 10 }}>
                <SIcon size={15} />
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0F172A', lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600, marginTop: 4 }}>{s.label}</div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 18, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#FFF', border: '1.5px solid #E2E8F0', borderRadius: 10, padding: '8px 14px', flex: 1, minWidth: 200 }}>
          <Search size={14} color="#94A3B8" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${cfg.label.toLowerCase()}s...`} style={{ border: 'none', outline: 'none', fontSize: '0.84rem', color: '#0F172A', flex: 1, background: 'none' }} />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ padding: '8px 14px', borderRadius: 10, border: '1.5px solid #E2E8F0', fontSize: '0.84rem', color: '#475569', fontWeight: 600, cursor: 'pointer', background: '#FFF', outline: 'none' }}>
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="under_review">Under Review</option>
          <option value="approved">Active</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Applications List */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#94A3B8', background: '#FFF', borderRadius: 14, border: '1px solid #E2E8F0' }}>
          <Icon size={40} style={{ marginBottom: 12, opacity: 0.3 }} />
          <p style={{ fontWeight: 700, fontSize: '1rem', margin: '0 0 6px' }}>No applications yet</p>
          <p style={{ fontSize: '0.84rem', margin: 0 }}>Click "+ New Application" to submit your first one.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map(app => <AppCard key={app.id} app={app} />)}
        </div>
      )}

      {/* Rejected reasons */}
      {applications.some(a => a.status === 'rejected' && a.reviewNote) && (
        <div style={{ marginTop: 20 }}>
          <SectionHeader title="Rejection Notes" />
          {applications.filter(a => a.status === 'rejected' && a.reviewNote).map(a => (
            <div key={a.id} style={{ padding: '12px 16px', borderRadius: 10, background: '#FEF2F2', border: '1px solid #FECACA', marginBottom: 8, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <XCircle size={15} color="#EF4444" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#0F172A' }}>{a.applicantName}</div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 2 }}>{a.reviewNote}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && <OnboardFormModal type={type} onClose={() => setShowForm(false)} onSubmit={handleSubmit} />}
    </div>
  );
}
