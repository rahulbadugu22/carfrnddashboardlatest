import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Users,
  MapPin,
  Store,
  ShoppingBag,
  CheckCircle,
  Clock,
  XCircle,
  Plus,
  Eye,
  Check,
  X,
  ChevronRight,
  Upload,
  FileText,
  Phone,
  Mail,
  User,
  Building2,
  CreditCard,
  Camera,
  Shield,
  Globe,
  AlertCircle,
  Search,
  BadgeCheck,
  Layers,
  Copy
} from 'lucide-react';
import { API_ENDPOINTS, getAuthHeaders } from '../config/api';

// ─── Operational data state ──────────────────────────────────────────────────
const MOCK_STATE_REPS = [];
const INITIAL_APPLICATIONS = [];

const TYPE_CONFIG = {
  state_rep: { label: 'State Representative', color: '#FF2B85', bg: '#FFF0F6', border: '#FFD6E8', icon: Users,       hired_by: 'Super Admin (Direct)', flow: null },
  zone_rep:  { label: 'Zone Representative',  color: '#6366F1', bg: '#EEF2FF', border: '#C7D2FE', icon: MapPin,      hired_by: 'State Representative', flow: 'A' },
  vendor:    { label: 'Vendor',               color: '#F59E0B', bg: '#FFFBEB', border: '#FDE68A', icon: Store,       hired_by: 'Zone Representative',  flow: 'A' },
  dealer:    { label: 'Dealer',               color: '#10B981', bg: '#ECFDF5', border: '#A7F3D0', icon: ShoppingBag, hired_by: 'State Representative (Direct)', flow: 'B' }
};

const STATUS_CONFIG = {
  pending: { label: 'Pending Review', color: '#F59E0B', bg: '#FFFBEB', border: '#FDE68A', icon: Clock },
  under_review: { label: 'Under Review', color: '#6366F1', bg: '#EEF2FF', border: '#C7D2FE', icon: Eye },
  approved: { label: 'Active', color: '#10B981', bg: '#ECFDF5', border: '#A7F3D0', icon: CheckCircle },
  rejected: { label: 'Rejected', color: '#EF4444', bg: '#FEF2F2', border: '#FECACA', icon: XCircle }
};

const STATES = ['Karnataka','Maharashtra','Kerala','Telangana','Tamil Nadu','Delhi','Gujarat','Rajasthan','UP','MP','West Bengal'];
const SHOP_TYPES = ['Service Centre','Car Wash','Fuel Station','Tyre Shop','Car Dealership','Spare Parts','Detailing Studio','Insurance Agent','Petrol Bunk','Other'];

const inputStyle = {
  width: '100%', padding: '10px 12px', borderRadius: 8,
  border: '1.5px solid #E2E8F0', fontSize: '0.84rem',
  color: '#0F172A', outline: 'none', fontFamily: 'inherit', background: '#FAFAFA'
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '4px 10px', borderRadius: 20,
      background: cfg.bg, border: `1px solid ${cfg.border}`,
      color: cfg.color, fontSize: '0.74rem', fontWeight: 700, whiteSpace: 'nowrap'
    }}>
      <Icon size={12} /> {cfg.label}
    </span>
  );
}

function TypeBadge({ type }) {
  const cfg = TYPE_CONFIG[type] || {};
  const Icon = cfg.icon || User;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '4px 10px', borderRadius: 20,
      background: cfg.bg, border: `1px solid ${cfg.border}`,
      color: cfg.color, fontSize: '0.74rem', fontWeight: 700, whiteSpace: 'nowrap'
    }}>
      <Icon size={12} /> {cfg.label}
    </span>
  );
}

function SectionHeader({ title }) {
  return (
    <div style={{
      fontSize: '0.78rem', fontWeight: 800, color: '#94A3B8',
      textTransform: 'uppercase', letterSpacing: '0.06em',
      marginBottom: 10, paddingBottom: 6, borderBottom: '1px solid #F1F5F9'
    }}>
      {title}
    </div>
  );
}

function FormField({ label, children }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: 5 }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function FileUploadField({ label, fieldKey, value, onChange }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: 5 }}>
        {label}
      </label>
      <label style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 8,
        border: `1.5px dashed ${value ? '#10B981' : '#E2E8F0'}`,
        background: value ? '#ECFDF5' : '#FAFAFA', cursor: 'pointer', transition: 'all 0.2s'
      }}>
        <Upload size={14} color={value ? '#10B981' : '#94A3B8'} />
        <span style={{ fontSize: '0.78rem', color: value ? '#065F46' : '#94A3B8', fontWeight: 600 }}>
          {value ? `\u2713 ${value}` : 'Click to upload'}
        </span>
        <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => onChange(fieldKey, e)} style={{ display: 'none' }} />
      </label>
    </div>
  );
}

function InfoField({ icon: Icon, label, value }) {
  return (
    <div style={{ background: '#F8FAFC', borderRadius: 10, padding: '14px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <Icon size={13} color="#94A3B8" />
        <span style={{ fontSize: '0.74rem', color: '#94A3B8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {label}
        </span>
      </div>
      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}>{value || '\u2014'}</div>
    </div>
  );
}

// ─── Hierarchy Flow ───────────────────────────────────────────────────────────
function FlowNode({ icon: Icon, label, sub, color, bg, border }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, flexShrink: 0, minWidth: 90 }}>
      <div style={{
        width: 52, height: 52, borderRadius: 14,
        background: bg, border: `2px solid ${border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', color
      }}>
        <Icon size={22} />
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap' }}>{label}</div>
        <div style={{ fontSize: '0.65rem', color: '#94A3B8', maxWidth: 92, lineHeight: 1.3, marginTop: 2 }}>{sub}</div>
      </div>
    </div>
  );
}

function Arrow({ color = '#CBD5E1' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '0 8px', flexShrink: 0, marginBottom: 20 }}>
      <div style={{ width: 28, height: 2, background: color, borderRadius: 2 }} />
      <div style={{
        width: 0, height: 0,
        borderTop: '6px solid transparent',
        borderBottom: '6px solid transparent',
        borderLeft: `8px solid ${color}`
      }} />
    </div>
  );
}

function HierarchyFlow() {
  // Shared root node
  const superAdmin = { icon: Shield, label: 'Super Admin', sub: 'CarFrnd HQ', color: '#FF2B85', bg: '#FFF0F6', border: '#FFD6E8' };
  const stateRep   = { icon: Users,  label: 'State Rep',   sub: 'Per-state manager', color: '#6366F1', bg: '#EEF2FF', border: '#C7D2FE' };

  // Flow A nodes after State Rep
  const flowANodes = [
    { icon: MapPin, label: 'Zone Rep', sub: 'Hired by State Rep', color: '#0EA5E9', bg: '#F0F9FF', border: '#BAE6FD' },
    { icon: Store,  label: 'Vendor',   sub: 'Hired by Zone Rep',  color: '#F59E0B', bg: '#FFFBEB', border: '#FDE68A' },
  ];

  // Flow B node after State Rep
  const flowBNodes = [
    { icon: ShoppingBag, label: 'Dealer', sub: 'Hired directly by State Rep', color: '#10B981', bg: '#ECFDF5', border: '#A7F3D0' },
  ];

  // Customer at end of both
  const customer = { icon: Users, label: 'Customer', sub: 'Tagged under Vendor / Dealer', color: '#8B5CF6', bg: '#F5F3FF', border: '#DDD6FE' };

  return (
    <div style={{
      background: '#FFF', borderRadius: 18, border: '1px solid #E2E8F0',
      padding: '28px 32px', marginBottom: 28, boxShadow: '0 4px 20px rgba(0,0,0,0.04)'
    }}>
      {/* Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
        <Layers size={18} color="#FF2B85" />
        <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Onboarding Hierarchy — Two Flows</h3>
      </div>

      {/* Shared root: Super Admin → State Rep */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 0 }}>
        {/* Super Admin + State Rep shared */}
        <FlowNode {...superAdmin} />
        <Arrow color="#FF2B85" />
        <FlowNode {...stateRep} />

        {/* Fork into two rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginLeft: 0 }}>

          {/* Flow A */}
          <div style={{
            display: 'flex', alignItems: 'center',
            background: 'linear-gradient(135deg,rgba(14,165,233,0.05) 0%,rgba(245,158,11,0.04) 100%)',
            border: '1.5px solid #BAE6FD', borderRadius: 14, padding: '14px 18px'
          }}>
            <div style={{
              fontSize: '0.68rem', fontWeight: 900, color: '#0EA5E9',
              background: '#F0F9FF', border: '1.5px solid #BAE6FD',
              borderRadius: 6, padding: '3px 8px', marginRight: 14, whiteSpace: 'nowrap', letterSpacing: '0.04em'
            }}>FLOW A</div>
            {flowANodes.map((n, i) => (
              <React.Fragment key={i}>
                <Arrow color="#BAE6FD" />
                <FlowNode {...n} />
              </React.Fragment>
            ))}
            <Arrow color="#DDD6FE" />
            <FlowNode {...customer} />
          </div>

          {/* Flow B */}
          <div style={{
            display: 'flex', alignItems: 'center',
            background: 'linear-gradient(135deg,rgba(16,185,129,0.05) 0%,rgba(139,92,246,0.04) 100%)',
            border: '1.5px solid #A7F3D0', borderRadius: 14, padding: '14px 18px'
          }}>
            <div style={{
              fontSize: '0.68rem', fontWeight: 900, color: '#10B981',
              background: '#ECFDF5', border: '1.5px solid #A7F3D0',
              borderRadius: 6, padding: '3px 8px', marginRight: 14, whiteSpace: 'nowrap', letterSpacing: '0.04em'
            }}>FLOW B</div>
            {flowBNodes.map((n, i) => (
              <React.Fragment key={i}>
                <Arrow color="#A7F3D0" />
                <FlowNode {...n} />
              </React.Fragment>
            ))}
            <Arrow color="#DDD6FE" />
            <FlowNode {...customer} />
          </div>

        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 20 }}>
        <div style={{
          padding: '10px 14px', borderRadius: 10,
          background: 'linear-gradient(135deg,rgba(14,165,233,0.06) 0%,rgba(245,158,11,0.04) 100%)',
          border: '1px solid #BAE6FD', display: 'flex', alignItems: 'flex-start', gap: 8
        }}>
          <div style={{ width: 18, height: 18, borderRadius: 5, background: '#0EA5E9', flexShrink: 0, marginTop: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: '#FFF', fontSize: '0.6rem', fontWeight: 900 }}>A</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.5 }}>
            <strong style={{ color: '#0F172A' }}>Flow A:</strong> State Rep hires Zone Rep &rarr; Zone Rep hires Vendor &rarr; QR stickers supplied to Vendor
          </div>
        </div>
        <div style={{
          padding: '10px 14px', borderRadius: 10,
          background: 'linear-gradient(135deg,rgba(16,185,129,0.06) 0%,rgba(139,92,246,0.04) 100%)',
          border: '1px solid #A7F3D0', display: 'flex', alignItems: 'flex-start', gap: 8
        }}>
          <div style={{ width: 18, height: 18, borderRadius: 5, background: '#10B981', flexShrink: 0, marginTop: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: '#FFF', fontSize: '0.6rem', fontWeight: 900 }}>B</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.5 }}>
            <strong style={{ color: '#0F172A' }}>Flow B:</strong> State Rep directly hires Dealer &rarr; QR stickers supplied to Dealer
          </div>
        </div>
      </div>

      {/* QR note */}
      <div style={{
        marginTop: 12, padding: '10px 14px', borderRadius: 10,
        background: 'rgba(255,43,133,0.04)', border: '1px solid #FFD6E8',
        display: 'flex', alignItems: 'flex-start', gap: 8
      }}>
        <AlertCircle size={14} color="#FF2B85" style={{ marginTop: 2, flexShrink: 0 }} />
        <div style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.5 }}>
          <strong style={{ color: '#FF2B85' }}>Approval:</strong> All applications come to Super Admin for review.
          After approval, dashboard credentials are sent to the member. Customers are tagged under their Vendor / Dealer / platform.
        </div>
      </div>
    </div>
  );
}

// ─── Credentials Modal ────────────────────────────────────────────────────────
function generateTempPassword() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!';
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function CredentialsModal({ app, onClose }) {
  const [copied, setCopied] = useState({});
  const tempPassword = React.useMemo(() => generateTempPassword(), [app.id]);
  const dashboardUrl  = 'https://dashboard.carfrnd.com/login';

  const copyToClipboard = (key, text) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(p => ({ ...p, [key]: true }));
      setTimeout(() => setCopied(p => ({ ...p, [key]: false })), 2000);
    });
  };

  const allCreds = `Dashboard URL: ${dashboardUrl}\nLogin Email: ${app.email}\nTemp Password: ${tempPassword}`;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 10001,
      background: 'rgba(15,23,42,0.72)', backdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }} onClick={onClose}>
      <div style={{
        width: '100%', maxWidth: 480,
        background: '#FFF', borderRadius: 20,
        boxShadow: '0 32px 64px rgba(0,0,0,0.25)',
        overflow: 'hidden'
      }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{
          padding: '22px 24px 18px',
          background: 'linear-gradient(135deg,#ECFDF5 0%,#F0FFF4 100%)',
          borderBottom: '1px solid #A7F3D0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: '#D1FAE5', border: '1.5px solid #6EE7B7',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <BadgeCheck size={22} color="#10B981" />
              </div>
              <div>
                <div style={{ fontWeight: 900, fontSize: '1rem', color: '#064E3B' }}>Application Approved!</div>
                <div style={{ fontSize: '0.78rem', color: '#059669' }}>Credentials generated — share with the member</div>
              </div>
            </div>
            <button onClick={onClose} style={{
              width: 32, height: 32, borderRadius: '50%', border: 'none',
              background: '#D1FAE5', color: '#059669', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Applicant info */}
        <div style={{ padding: '16px 24px 0' }}>
          <div style={{
            background: '#F8FAFC', borderRadius: 10, padding: '12px 14px',
            display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: '#EEF2FF', border: '1.5px solid #C7D2FE',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#6366F1', fontWeight: 800, fontSize: '0.88rem'
            }}>
              {app.applicantName.split(' ').map(p => p[0]).join('').substring(0,2)}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0F172A' }}>{app.applicantName}</div>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{TYPE_CONFIG[app.type]?.label} &middot; {app.city}, {app.state}</div>
            </div>
          </div>

          {/* Credentials */}
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
            Login Credentials
          </div>

          {[
            { key: 'url',   label: 'Dashboard URL',    value: dashboardUrl,   icon: Globe },
            { key: 'email', label: 'Login Email',       value: app.email,      icon: Mail },
            { key: 'pass',  label: 'Temporary Password', value: tempPassword,  icon: Shield }
          ].map(row => (
            <div key={row.key} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '11px 14px', borderRadius: 10,
              border: '1.5px solid #E2E8F0', background: '#FAFAFA', marginBottom: 8
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <row.icon size={14} color="#94A3B8" style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.7rem', color: '#94A3B8', fontWeight: 700 }}>{row.label}</div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0F172A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {row.key === 'pass' ? '•'.repeat(row.value.length) : row.value}
                  </div>
                </div>
              </div>
              <button onClick={() => copyToClipboard(row.key, row.value)} style={{
                padding: '5px 12px', borderRadius: 8, border: 'none', flexShrink: 0,
                background: copied[row.key] ? '#ECFDF5' : '#F1F5F9',
                color: copied[row.key] ? '#10B981' : '#64748B',
                fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 4, transition: 'all 0.2s', marginLeft: 8
              }}>
                {copied[row.key] ? <><CheckCircle size={12}/> Copied!</> : <><Copy size={12}/> Copy</>}
              </button>
            </div>
          ))}

          {/* Info callout */}
          <div style={{
            margin: '16px 0 0', padding: '10px 14px', borderRadius: 10,
            background: '#FFFBEB', border: '1px solid #FDE68A',
            display: 'flex', alignItems: 'flex-start', gap: 8
          }}>
            <AlertCircle size={14} color="#F59E0B" style={{ marginTop: 2, flexShrink: 0 }} />
            <div style={{ fontSize: '0.76rem', color: '#78350F', lineHeight: 1.5 }}>
              The member must <strong>change their password</strong> on first login.
              Credentials are generated by the system and should be shared securely via email or direct message.
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div style={{ padding: '16px 24px 24px', display: 'flex', gap: 10 }}>
          <button onClick={() => copyToClipboard('all', allCreds)} style={{
            flex: 1, padding: '11px', borderRadius: 10,
            border: '1.5px solid #E2E8F0', background: '#F8FAFC',
            color: '#475569', fontWeight: 700, fontSize: '0.84rem',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
          }}>
            {copied.all ? <><CheckCircle size={14} color="#10B981"/> Copied All!</> : <><Copy size={14}/> Copy All Credentials</>}
          </button>
          <button onClick={onClose} style={{
            flex: 1, padding: '11px', borderRadius: 10, border: 'none',
            background: 'linear-gradient(135deg,#10B981 0%,#059669 100%)',
            color: '#FFF', fontWeight: 800, fontSize: '0.84rem',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            boxShadow: '0 6px 16px rgba(16,185,129,0.3)'
          }}>
            <Check size={14}/> Done
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Application Detail Modal ─────────────────────────────────────────────────
function ApplicationDetailModal({ app, onClose, onApprove, onReject, onMarkReview }) {
  const [note, setNote] = useState(app.reviewNote || '');
  const [tab, setTab] = useState('profile');
  const [showCreds, setShowCreds] = useState(false);

  const docItems = [
    { key: 'photo', label: 'Applicant Photo', icon: Camera },
    { key: 'aadhaarDoc', label: 'Aadhaar Card', icon: CreditCard },
    { key: 'panDoc', label: 'PAN Card', icon: FileText },
    { key: 'addressProof', label: 'Address Proof', icon: MapPin },
    ...(app.type !== 'zone_rep' && app.type !== 'state_rep' ? [
      { key: 'gstDoc', label: 'GST Certificate', icon: FileText },
      { key: 'shopPhoto', label: 'Shop Photo', icon: Camera }
    ] : [])
  ];

  return (
    <>
    <div style={{
      position: 'fixed', inset: 0, zIndex: 10000,
      background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }} onClick={onClose}>
      <div style={{
        width: '100%', maxWidth: 780, maxHeight: '92vh',
        background: '#FFF', borderRadius: 20,
        boxShadow: '0 32px 64px rgba(0,0,0,0.22)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden'
      }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{
          padding: '22px 28px 18px', borderBottom: '1px solid #E2E8F0',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <TypeBadge type={app.type} />
              <StatusBadge status={app.status} />
            </div>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>{app.applicantName}</h2>
            <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '4px 0 0' }}>
              Application ID: <strong>{app.id}</strong> &middot; Submitted {app.submittedDate}
            </p>
          </div>
          <button onClick={onClose} style={{
            width: 36, height: 36, borderRadius: '50%', border: 'none',
            background: '#F1F5F9', color: '#64748B', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid #E2E8F0', padding: '0 28px' }}>
          {[
            { id: 'profile', label: 'Profile & Contact' },
            { id: 'documents', label: 'Documents' },
            { id: 'business', label: 'Business Info' },
            { id: 'banking', label: 'Banking' }
          ].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              padding: '12px 16px', border: 'none', background: 'none', cursor: 'pointer',
              fontSize: '0.82rem', fontWeight: 700,
              color: tab === t.id ? '#FF2B85' : '#64748B',
              borderBottom: tab === t.id ? '2px solid #FF2B85' : '2px solid transparent',
              transition: 'all 0.2s'
            }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
          {tab === 'profile' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <InfoField icon={User} label="Full Name" value={app.applicantName} />
              <InfoField icon={Mail} label="Email" value={app.email} />
              <InfoField icon={Phone} label="Phone" value={app.phone} />
              <InfoField icon={MapPin} label="City / State" value={`${app.city}, ${app.state}`} />
              <InfoField icon={Globe} label="Zone" value={app.zone} />
              <InfoField icon={Shield} label="Experience" value={app.experience} />
              <InfoField icon={Users} label="Assigned State Rep" value={app.srName || '\u2014'} />
              {app.zrName && <InfoField icon={MapPin} label="Assigned Zone Rep" value={app.zrName} />}
            </div>
          )}

          {tab === 'documents' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 18 }}>
                <InfoField icon={CreditCard} label="Aadhaar Number" value={app.aadhaar} />
                <InfoField icon={FileText} label="PAN Number" value={app.pan} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {docItems.map(doc => (
                  <div key={doc.key} style={{
                    border: '1.5px dashed #E2E8F0', borderRadius: 12,
                    padding: '14px', display: 'flex', alignItems: 'center', gap: 12
                  }}>
                    <div style={{
                      width: 38, height: 38, borderRadius: 10,
                      background: app[doc.key] ? '#ECFDF5' : '#F8FAFC',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: app[doc.key] ? '#10B981' : '#94A3B8'
                    }}>
                      <doc.icon size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A' }}>{doc.label}</div>
                      <div style={{ fontSize: '0.72rem', color: app[doc.key] ? '#10B981' : '#EF4444', fontWeight: 600 }}>
                        {app[doc.key] ? '\u2713 Uploaded' : '\u2717 Not uploaded'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'business' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {app.businessName
                ? <>
                    <InfoField icon={Building2} label="Business Name" value={app.businessName} />
                    <InfoField icon={Store} label="Shop Type" value={app.shopType || '\u2014'} />
                    <InfoField icon={FileText} label="GST Number" value={app.gst || 'Not provided'} />
                  </>
                : <div style={{ gridColumn: '1/-1', color: '#64748B', fontSize: '0.88rem', padding: 16, background: '#F8FAFC', borderRadius: 10 }}>
                    No business entity \u2014 individual applicant (Zone Representative).
                  </div>
              }
            </div>
          )}

          {tab === 'banking' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <InfoField icon={CreditCard} label="Bank Account No." value={app.bankAccount} />
              <InfoField icon={FileText} label="IFSC Code" value={app.ifsc} />
            </div>
          )}

          {/* Review note */}
          <div style={{ marginTop: 24 }}>
            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: 8 }}>
              Review Note / Admin Remarks
            </label>
            <textarea
              value={note} onChange={e => setNote(e.target.value)}
              placeholder="Add internal notes about this application..."
              rows={3}
              style={{
                width: '100%', padding: '12px 14px', borderRadius: 10,
                border: '1.5px solid #E2E8F0', fontSize: '0.84rem',
                fontFamily: 'inherit', color: '#0F172A', resize: 'vertical', outline: 'none'
              }}
            />
          </div>

          {app.status === 'approved' && app.dashboardCredentialsSent && (
            <div style={{
              marginTop: 14, padding: '12px 16px', borderRadius: 12,
              background: '#ECFDF5', border: '1px solid #A7F3D0',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BadgeCheck size={18} color="#10B981" />
                <span style={{ fontSize: '0.84rem', color: '#065F46', fontWeight: 600 }}>
                  Approved &amp; credentials generated for {app.email}
                </span>
              </div>
              <button onClick={() => setShowCreds(true)} style={{
                padding: '6px 14px', borderRadius: 8, border: '1.5px solid #A7F3D0',
                background: '#D1FAE5', color: '#065F46', fontSize: '0.78rem',
                fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5
              }}>
                <Eye size={13}/> View Credentials
              </button>
            </div>
          )}
        </div>

        {/* Actions */}
        {app.status !== 'approved' && app.status !== 'rejected' && (
          <div style={{ padding: '16px 28px', borderTop: '1px solid #E2E8F0', display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            {app.status === 'pending' && (
              <button onClick={() => onMarkReview(app.id)} style={{
                padding: '10px 20px', borderRadius: 10, border: '1.5px solid #C7D2FE',
                background: '#EEF2FF', color: '#6366F1', fontWeight: 700, fontSize: '0.84rem',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6
              }}>
                <Eye size={15} /> Mark Under Review
              </button>
            )}
            <button onClick={() => onReject(app.id, note)} style={{
              padding: '10px 20px', borderRadius: 10, border: '1.5px solid #FECACA',
              background: '#FEF2F2', color: '#EF4444', fontWeight: 700, fontSize: '0.84rem',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6
            }}>
              <X size={15} /> Reject
            </button>
            <button onClick={() => { onApprove(app.id, note); setShowCreds(true); }} style={{
              padding: '10px 24px', borderRadius: 10, border: 'none',
              background: 'linear-gradient(135deg,#10B981 0%,#059669 100%)',
              color: '#FFF', fontWeight: 800, fontSize: '0.84rem',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
              boxShadow: '0 6px 16px rgba(16,185,129,0.35)'
            }}>
              <Check size={15} /> Approve &amp; Generate Credentials
            </button>
          </div>
        )}
      </div>
    </div>

    {showCreds && <CredentialsModal app={app} onClose={() => { setShowCreds(false); onClose(); }} />}
    </>
  );
}

// ─── Onboard Form ─────────────────────────────────────────────────────────────
function OnboardForm({ type, onClose, onSubmit, stateReps }) {
  const cfg = TYPE_CONFIG[type];
  const Icon = cfg.icon;
  const [form, setForm] = useState({
    applicantName: '', email: '', phone: '', city: '', state: '', zone: '',
    assignedStateRep: '', aadhaar: '', pan: '',
    businessName: '', gst: '', shopType: '', experience: '',
    bankAccount: '', ifsc: '',
    photo: null, aadhaarDoc: null, panDoc: null, addressProof: null, gstDoc: null, shopPhoto: null
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const handleFile = (key, e) => { const f = e.target.files?.[0]; if (f) set(key, f.name); };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form, type, id: 'APP' + Date.now(), status: 'pending',
      submittedDate: new Date().toISOString().split('T')[0],
      srName: stateReps.find(s => s.id === form.assignedStateRep)?.name || '',
      reviewNote: '', dashboardCredentialsSent: false
    });
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 10000,
      background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }} onClick={onClose}>
      <div style={{
        width: '100%', maxWidth: 720, maxHeight: '90vh',
        background: '#FFF', borderRadius: 20,
        boxShadow: '0 32px 64px rgba(0,0,0,0.22)',
        display: 'flex', flexDirection: 'column', overflow: 'hidden'
      }} onClick={e => e.stopPropagation()}>

        <div style={{
          padding: '20px 28px 16px',
          background: `linear-gradient(135deg,${cfg.color}14 0%,#FFF 100%)`,
          borderBottom: '1px solid #E2E8F0',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12, background: cfg.bg,
              border: `1.5px solid ${cfg.border}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: cfg.color
            }}>
              <Icon size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                Onboard {cfg.label}
              </h2>
              <p style={{ fontSize: '0.76rem', color: '#64748B', margin: '2px 0 0' }}>
                Hired by: {cfg.hired_by}
              </p>
            </div>
          </div>
          <button onClick={onClose} style={{
            width: 34, height: 34, borderRadius: '50%', border: 'none',
            background: '#F1F5F9', color: '#64748B', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
          <SectionHeader title="Personal Information" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
            <FormField label="Full Name *">
              <input value={form.applicantName} onChange={e => set('applicantName', e.target.value)}
                placeholder="Enter full name" required style={inputStyle} />
            </FormField>
            <FormField label="Phone Number *">
              <input value={form.phone} onChange={e => set('phone', e.target.value)}
                placeholder="+91 XXXXX XXXXX" required style={inputStyle} />
            </FormField>
            <FormField label="Email Address *">
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                placeholder="email@example.com" required style={inputStyle} />
            </FormField>
            <FormField label="Experience">
              <input value={form.experience} onChange={e => set('experience', e.target.value)}
                placeholder="e.g. 3 years in field sales" style={inputStyle} />
            </FormField>
          </div>

          <SectionHeader title="Location & Assignment" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
            <FormField label="State *">
              <select value={form.state} onChange={e => set('state', e.target.value)} required style={inputStyle}>
                <option value="">Select State</option>
                {STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
            <FormField label="City *">
              <input value={form.city} onChange={e => set('city', e.target.value)}
                placeholder="City name" required style={inputStyle} />
            </FormField>
            <FormField label="Zone / Area">
              <input value={form.zone} onChange={e => set('zone', e.target.value)}
                placeholder="e.g. North Bengaluru" style={inputStyle} />
            </FormField>
            <FormField label="Assigned State Representative *">
              <select value={form.assignedStateRep} onChange={e => set('assignedStateRep', e.target.value)}
                required style={inputStyle}>
                <option value="">Select State Rep</option>
                {stateReps.map(sr => (
                  <option key={sr.id} value={sr.id}>{sr.name} — {sr.state}</option>
                ))}
              </select>
            </FormField>
          </div>

          {type !== 'zone_rep' && (
            <>
              <SectionHeader title="Business Information" />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
                <FormField label="Business Name *">
                  <input value={form.businessName} onChange={e => set('businessName', e.target.value)}
                    placeholder="Registered business name" required style={inputStyle} />
                </FormField>
                <FormField label="Shop / Business Type">
                  <select value={form.shopType} onChange={e => set('shopType', e.target.value)} style={inputStyle}>
                    <option value="">Select Type</option>
                    {SHOP_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </FormField>
                <FormField label="GST Number">
                  <input value={form.gst} onChange={e => set('gst', e.target.value)}
                    placeholder="e.g. 29ABCDE1234F1Z5" style={inputStyle} />
                </FormField>
              </div>
            </>
          )}

          <SectionHeader title="KYC Details" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
            <FormField label="Aadhaar Number *">
              <input value={form.aadhaar} onChange={e => set('aadhaar', e.target.value)}
                placeholder="XXXX XXXX XXXX" required style={inputStyle} />
            </FormField>
            <FormField label="PAN Number *">
              <input value={form.pan} onChange={e => set('pan', e.target.value)}
                placeholder="ABCDE1234F" required style={inputStyle} />
            </FormField>
          </div>

          <SectionHeader title="Document Uploads" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
            <FileUploadField label="Applicant Photo *" fieldKey="photo" value={form.photo} onChange={handleFile} />
            <FileUploadField label="Aadhaar Card *" fieldKey="aadhaarDoc" value={form.aadhaarDoc} onChange={handleFile} />
            <FileUploadField label="PAN Card *" fieldKey="panDoc" value={form.panDoc} onChange={handleFile} />
            <FileUploadField label="Address Proof *" fieldKey="addressProof" value={form.addressProof} onChange={handleFile} />
            {type !== 'zone_rep' && (
              <>
                <FileUploadField label="GST Certificate" fieldKey="gstDoc" value={form.gstDoc} onChange={handleFile} />
                <FileUploadField label="Shop / Outlet Photo" fieldKey="shopPhoto" value={form.shopPhoto} onChange={handleFile} />
              </>
            )}
          </div>

          <SectionHeader title="Bank Account Details" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 24 }}>
            <FormField label="Bank Account Number *">
              <input value={form.bankAccount} onChange={e => set('bankAccount', e.target.value)}
                placeholder="Account number" required style={inputStyle} />
            </FormField>
            <FormField label="IFSC Code *">
              <input value={form.ifsc} onChange={e => set('ifsc', e.target.value)}
                placeholder="e.g. HDFC0001234" required style={inputStyle} />
            </FormField>
          </div>

          <button type="submit" style={{
            width: '100%', padding: '14px', borderRadius: 12, border: 'none',
            background: `linear-gradient(135deg,${cfg.color} 0%,${cfg.color}CC 100%)`,
            color: '#FFF', fontWeight: 800, fontSize: '0.95rem',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            boxShadow: `0 8px 20px ${cfg.color}40`
          }}>
            <Plus size={18} /> Submit Onboarding Application
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Application Card ─────────────────────────────────────────────────────────
function ApplicationCard({ app, onView }) {
  const cfg = TYPE_CONFIG[app.type] || { label: app.type, color: '#64748B', bg: '#F8FAFC', border: '#E2E8F0', icon: FileText };
  const Icon = cfg.icon;
  return (
    <div
      onClick={() => onView(app)}
      style={{
        background: '#FFF', borderRadius: 14, border: '1px solid #E2E8F0',
        padding: '18px 20px', cursor: 'pointer', transition: 'all 0.2s',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
      }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.1)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; e.currentTarget.style.transform = 'translateY(0)'; }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 10,
            background: cfg.bg, border: `1.5px solid ${cfg.border}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: cfg.color
          }}>
            <Icon size={18} />
          </div>
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A' }}>{app.applicantName}</div>
            <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>{app.id}</div>
          </div>
        </div>
        <StatusBadge status={app.status} />
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <TypeBadge type={app.type} />
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>
          <MapPin size={11} /> {app.city}, {app.state}
        </span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '0.74rem', color: '#94A3B8' }}>Submitted: {app.submittedDate}</div>
        <button style={{
          padding: '5px 12px', borderRadius: 8, border: 'none',
          background: '#F1F5F9', color: '#475569', fontSize: '0.74rem',
          fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4
        }}>
          <Eye size={11} /> Review
        </button>
      </div>
    </div>
  );
}

// ─── State Reps Tab ───────────────────────────────────────────────────────────
function StateRepsTab({ stateReps }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 16 }}>
      {stateReps.map(sr => (
        <div key={sr.id} style={{
          background: '#FFF', borderRadius: 14, border: '1px solid #E2E8F0',
          padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{
              width: 46, height: 46, borderRadius: 12, background: '#EEF2FF',
              border: '1.5px solid #C7D2FE', display: 'flex', alignItems: 'center',
              justifyContent: 'center', color: '#6366F1', fontWeight: 800, fontSize: '1rem'
            }}>
              {sr.name.split(' ').map(p => p[0]).join('').substring(0, 2)}
            </div>
            <div>
              <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.95rem' }}>{sr.name}</div>
              <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{sr.state} &middot; {sr.city}</div>
            </div>
            <span style={{
              marginLeft: 'auto', padding: '3px 10px', borderRadius: 20,
              background: '#ECFDF5', border: '1px solid #A7F3D0',
              color: '#10B981', fontSize: '0.72rem', fontWeight: 700
            }}>Active</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 14 }}>
            {[
              { label: 'Zones', value: sr.zonesManaged },
              { label: 'Vendors', value: sr.vendorsOnboarded },
              { label: 'Dealers', value: sr.dealersOnboarded }
            ].map(s => (
              <div key={s.label} style={{ textAlign: 'center', padding: '10px 8px', background: '#F8FAFC', borderRadius: 8 }}>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A' }}>{s.value}</div>
                <div style={{ fontSize: '0.68rem', color: '#94A3B8', fontWeight: 600 }}>{s.label}</div>
              </div>
            ))}
          </div>
          <div style={{ paddingTop: 12, borderTop: '1px solid #F1F5F9' }}>
            <div style={{ fontSize: '0.76rem', color: '#64748B' }}><strong style={{ color: '#475569' }}>Email:</strong> {sr.email}</div>
            <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: 2 }}><strong style={{ color: '#475569' }}>Phone:</strong> {sr.phone}</div>
            <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: 2 }}><strong style={{ color: '#475569' }}>Since:</strong> {sr.joinedDate}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function OnboardingTab() {
  const [applications, setApplications] = useState([]);
  const [stateReps, setStateReps] = useState([]);
  const [activeSection, setActiveSection] = useState('applications');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedApp, setSelectedApp] = useState(null);
  const [addFormType, setAddFormType] = useState(null);

  const loadOnboardingData = useCallback(async () => {
    try {
      const [appRes, staffRes] = await Promise.all([
        fetch(API_ENDPOINTS.onboarding, { headers: getAuthHeaders() }),
        fetch(API_ENDPOINTS.staff, { headers: getAuthHeaders() }),
      ]);
      if (appRes.ok) {
        const data = await appRes.json();
        setApplications((data.applications || []).map(a => ({
          ...a,
          submittedDate: a.submittedAt ? new Date(a.submittedAt).toISOString().split('T')[0] : '',
          reviewNote: a.reviewerNotes || ''
        })));
      }
      if (staffRes.ok) {
        const sData = await staffRes.json();
        const reps = (sData.staff || []).filter(s => s.role_name === 'State Representative').map(s => ({
          id: s.employee_id || s.id,
          name: s.name,
          state: s.state,
          city: s.region_district,
          email: s.email,
          phone: s.mobile,
          joinedDate: s.created_at ? new Date(s.created_at).toISOString().split('T')[0] : '',
          zonesManaged: 1,
          vendorsOnboarded: 0,
          dealersOnboarded: 0,
        }));
        setStateReps(reps);
      }
    } catch (err) {
      console.error('Failed to load onboarding hub data:', err);
    }
  }, []);

  useEffect(() => {
    loadOnboardingData();
  }, [loadOnboardingData]);

  const filteredApps = useMemo(() => applications.filter(a => {
    if (filterStatus !== 'all' && a.status !== filterStatus) return false;
    if (filterType !== 'all' && a.type !== filterType) return false;
    if (search) {
      const q = search.toLowerCase();
      return a.applicantName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q);
    }
    return true;
  }), [applications, filterStatus, filterType, search]);

  const counts = useMemo(() => ({
    all: applications.length,
    pending: applications.filter(a => a.status === 'pending').length,
    under_review: applications.filter(a => a.status === 'under_review').length,
    approved: applications.filter(a => a.status === 'approved').length,
    rejected: applications.filter(a => a.status === 'rejected').length,
  }), [applications]);

  const handleApprove = async (id, note) => {
    await fetch(API_ENDPOINTS.onboardingStatus(id), {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status: 'approved', reviewerNotes: note || '' }),
    });
    await loadOnboardingData();
    setSelectedApp(null);
  };

  const handleReject = async (id, note) => {
    await fetch(API_ENDPOINTS.onboardingStatus(id), {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status: 'rejected', reviewerNotes: note || '' }),
    });
    await loadOnboardingData();
    setSelectedApp(null);
  };

  const handleMarkReview = async (id) => {
    await fetch(API_ENDPOINTS.onboardingStatus(id), {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status: 'under_review' }),
    });
    await loadOnboardingData();
  };

  const handleAddSubmit = async (newApp) => {
    await fetch(API_ENDPOINTS.onboarding, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(newApp),
    });
    await loadOnboardingData();
    setAddFormType(null);
  };

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1400, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0F172A', margin: '0 0 6px' }}>
              Onboarding Hub
            </h1>
            <p style={{ color: '#64748B', fontSize: '0.88rem', margin: 0 }}>
              Manage Zone Representatives, Vendors &amp; Dealers &mdash; review applications &amp; approve credentials
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {[
              { type: 'state_rep', label: 'State Rep' },
              { type: 'zone_rep', label: 'Zone Rep' },
              { type: 'vendor', label: 'Vendor' },
              { type: 'dealer', label: 'Dealer' }
            ].map(btn => {
              const cfg = TYPE_CONFIG[btn.type];
              return (
                <button key={btn.type} onClick={() => setAddFormType(btn.type)} style={{
                  padding: '10px 16px', borderRadius: 10,
                  border: `1.5px solid ${cfg.border}`,
                  background: cfg.bg, color: cfg.color,
                  fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 6
                }}>
                  <Plus size={14} /> Onboard {btn.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <HierarchyFlow />

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 14, marginBottom: 28 }}>
        {[
          { label: 'Total', value: counts.all, color: '#6366F1', bg: '#EEF2FF', border: '#C7D2FE', icon: FileText },
          { label: 'Pending', value: counts.pending, color: '#F59E0B', bg: '#FFFBEB', border: '#FDE68A', icon: Clock },
          { label: 'Under Review', value: counts.under_review, color: '#0EA5E9', bg: '#F0F9FF', border: '#BAE6FD', icon: Eye },
          { label: 'Active', value: counts.approved, color: '#10B981', bg: '#ECFDF5', border: '#A7F3D0', icon: CheckCircle },
          { label: 'Rejected', value: counts.rejected, color: '#EF4444', bg: '#FEF2F2', border: '#FECACA', icon: XCircle }
        ].map(stat => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} style={{
              background: '#FFF', borderRadius: 14, border: '1px solid #E2E8F0',
              padding: '18px 20px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: stat.bg, border: `1px solid ${stat.border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: stat.color, marginBottom: 10
              }}>
                <Icon size={16} />
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0F172A', lineHeight: 1 }}>{stat.value}</div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600, marginTop: 4 }}>{stat.label}</div>
            </div>
          );
        })}
      </div>

      {/* Section tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: '#F1F5F9', borderRadius: 10, padding: 4, width: 'fit-content' }}>
        {[
          { id: 'applications', label: 'Applications', icon: FileText },
          { id: 'state_reps', label: 'State Representatives', icon: Users }
        ].map(t => (
          <button key={t.id} onClick={() => setActiveSection(t.id)} style={{
            padding: '8px 16px', borderRadius: 8, border: 'none',
            background: activeSection === t.id ? '#FFF' : 'none',
            color: activeSection === t.id ? '#FF2B85' : '#64748B',
            fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 6,
            boxShadow: activeSection === t.id ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
            transition: 'all 0.2s'
          }}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {activeSection === 'applications' && (
        <>
          <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: '#FFF', border: '1.5px solid #E2E8F0', borderRadius: 10,
              padding: '8px 14px', flex: '1', minWidth: 200
            }}>
              <Search size={15} color="#94A3B8" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search applications..."
                style={{ border: 'none', outline: 'none', fontSize: '0.84rem', color: '#0F172A', flex: 1, background: 'none' }}
              />
            </div>
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{
              padding: '8px 14px', borderRadius: 10, border: '1.5px solid #E2E8F0',
              fontSize: '0.84rem', color: '#475569', fontWeight: 600, cursor: 'pointer',
              background: '#FFF', outline: 'none'
            }}>
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="under_review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{
              padding: '8px 14px', borderRadius: 10, border: '1.5px solid #E2E8F0',
              fontSize: '0.84rem', color: '#475569', fontWeight: 600, cursor: 'pointer',
              background: '#FFF', outline: 'none'
            }}>
              <option value="all">All Types</option>
              <option value="state_rep">State Representative</option>
              <option value="zone_rep">Zone Representative</option>
              <option value="vendor">Vendor</option>
              <option value="dealer">Dealer</option>
            </select>
          </div>

          {filteredApps.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: '60px 20px', color: '#94A3B8',
              background: '#FFF', borderRadius: 14, border: '1px solid #E2E8F0'
            }}>
              <FileText size={40} style={{ marginBottom: 12, opacity: 0.4 }} />
              <p style={{ fontWeight: 700, fontSize: '1rem' }}>No applications found</p>
              <p style={{ fontSize: '0.84rem' }}>Try adjusting filters or start a new onboarding.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(310px,1fr))', gap: 16 }}>
              {filteredApps.map(app => (
                <ApplicationCard key={app.id} app={app} onView={setSelectedApp} />
              ))}
            </div>
          )}
        </>
      )}

      {activeSection === 'state_reps' && <StateRepsTab stateReps={stateReps} />}

      {selectedApp && (
        <ApplicationDetailModal
          app={selectedApp}
          onClose={() => setSelectedApp(null)}
          onApprove={handleApprove}
          onReject={handleReject}
          onMarkReview={handleMarkReview}
        />
      )}

      {addFormType && (
        <OnboardForm
          type={addFormType}
          stateReps={stateReps}
          onClose={() => setAddFormType(null)}
          onSubmit={handleAddSubmit}
        />
      )}
    </div>
  );
}
