import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
  Building2, 
  Store, 
  MapPin, 
  Plus, 
  Phone, 
  Mail, 
  CheckCircle2, 
  Search, 
  Filter, 
  Layers, 
  ShieldCheck, 
  ExternalLink, 
  RefreshCw, 
  Award, 
  Clock, 
  ChevronRight,
  Eye,
  Check,
  X,
  Sparkles,
  Car,
  ArrowRight,
  FileText,
  Upload,
  Image,
  Trash2,
  Download,
  ZoomIn,
  ZoomOut,
  AlertTriangle
} from 'lucide-react';
import { API_ENDPOINTS } from '../config/api';

const SAMPLE_AGREEMENT_DATA_URL = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="650" height="900" viewBox="0 0 650 900" fill="none"><rect width="650" height="900" rx="12" fill="%23FFFFFF"/><rect x="25" y="25" width="600" height="850" rx="10" stroke="%23CBD5E1" stroke-width="2" fill="%23FAFAFA"/><rect x="45" y="45" width="560" height="100" rx="8" fill="%230B3C95"/><text x="70" y="85" fill="%23FFFFFF" font-family="sans-serif" font-size="22" font-weight="bold">CARFRND TECHNOLOGIES</text><text x="70" y="115" fill="%2393C5FD" font-family="sans-serif" font-size="13" font-weight="600">OFFICIAL CHANNEL PARTNER &amp; SERVICE AGREEMENT</text><circle cx="550" cy="95" r="28" fill="%23FFFFFF" fill-opacity="0.2"/><path d="M540 95L547 102L562 87" stroke="%2310B981" stroke-width="4" stroke-linecap="round"/><rect x="45" y="165" width="560" height="42" rx="6" fill="%23EFF6FF" stroke="%23BFDBFE"/><text x="65" y="191" fill="%231E3A8A" font-family="sans-serif" font-size="12" font-weight="bold">CONTRACT ID: CF-AGR-2026-9041 • STATUS: SIGNED &amp; KYC VERIFIED</text><text x="45" y="245" fill="%230F172A" font-family="sans-serif" font-size="15" font-weight="bold">1. MASTER PARTNERSHIP ENGAGEMENT</text><text x="45" y="272" fill="%23475569" font-family="sans-serif" font-size="12">This Service Level Agreement governs the relationship between CarFrnd Mobility Pvt Ltd</text><text x="45" y="292" fill="%23475569" font-family="sans-serif" font-size="12">and the authorized Partner named below for smart QR tagging and customer services.</text><rect x="45" y="315" width="560" height="80" rx="8" fill="%23F1F5F9" stroke="%23E2E8F0"/><text x="65" y="342" fill="%231E293B" font-family="sans-serif" font-size="13" font-weight="bold">Partner Entity: Authorized Detailing &amp; Dealership Network</text><text x="65" y="363" fill="%2364748B" font-family="sans-serif" font-size="12">GSTIN / Registration: 29AAACA1234F1Z8 • Authorized Signatory Verified</text><text x="65" y="381" fill="%2364748B" font-family="sans-serif" font-size="12">Scope: Wash Bay Allocations, Tag Supply, Customer Digital Check-in</text><text x="45" y="435" fill="%230F172A" font-family="sans-serif" font-size="15" font-weight="bold">2. OBLIGATIONS &amp; AUDIT BADGE COMPLIANCE</text><text x="45" y="462" fill="%23475569" font-family="sans-serif" font-size="12">• Dedicated bay turnaround time guaranteed under 40 minutes per standard service.</text><text x="45" y="484" fill="%23475569" font-family="sans-serif" font-size="12">• Mandatory CarFrnd Verified Badge inspection and physical site audit.</text><text x="45" y="506" fill="%23475569" font-family="sans-serif" font-size="12">• Incentive payouts calculated dynamically and disbursed per schedule.</text><rect x="45" y="535" width="560" height="180" rx="8" stroke="%23CBD5E1" stroke-dasharray="5 5" fill="%23F8FAFC"/><text x="65" y="568" fill="%2364748B" font-family="sans-serif" font-size="13" font-weight="bold">NOTARIZATION &amp; STAMPS</text><circle cx="130" cy="630" r="44" fill="%23059669" fill-opacity="0.1" stroke="%23059669" stroke-width="2.5"/><text x="98" y="626" fill="%23059669" font-family="sans-serif" font-size="11" font-weight="bold">CARFRND</text><text x="91" y="642" fill="%23059669" font-family="sans-serif" font-size="10">AUTHORIZED</text><circle cx="510" cy="630" r="42" fill="%237C3AED" fill-opacity="0.1" stroke="%237C3AED" stroke-width="2.5"/><text x="480" y="627" fill="%237C3AED" font-family="sans-serif" font-size="10" font-weight="bold">NOTARIZED</text><text x="484" y="642" fill="%237C3AED" font-family="sans-serif" font-size="9">STAMP &amp; SIGN</text><path d="M250 645 C 270 600, 300 670, 350 610" stroke="%231E40AF" stroke-width="3.5" fill="none" stroke-linecap="round"/><text x="265" y="670" fill="%2394A3B8" font-family="sans-serif" font-size="11">Authorized Partner Signatory</text><line x1="45" y1="745" x2="605" y2="745" stroke="%23E2E8F0"/><text x="45" y="775" fill="%2394A3B8" font-family="sans-serif" font-size="11">Verified &amp; Archived in CarFrnd Partner Governance Vault • Document Valid 2026-2028</text></svg>`;

const SAMPLE_PHOTO_DATA_URL = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="650" height="450" viewBox="0 0 650 450" fill="none"><rect width="650" height="450" rx="12" fill="%230F172A"/><rect x="25" y="25" width="600" height="400" rx="10" fill="%231E293B"/><rect x="45" y="45" width="260" height="40" rx="8" fill="%230B3C95"/><text x="65" y="70" fill="%23FFFFFF" font-family="sans-serif" font-size="14" font-weight="bold">CARFRND WORKSHOP AUDIT</text><rect x="460" y="45" width="145" height="40" rx="8" fill="%23ECFDF5"/><text x="475" y="70" fill="%23065F46" font-family="sans-serif" font-size="13" font-weight="bold">GPS VERIFIED</text><rect x="55" y="110" width="540" height="260" rx="8" fill="%230F172A" stroke="%23334155"/><rect x="75" y="140" width="150" height="200" rx="8" fill="%231E3A8A" stroke="%233B82F6" stroke-width="2"/><text x="95" y="230" fill="%23FFFFFF" font-family="sans-serif" font-size="14" font-weight="bold">WASH BAY 1</text><text x="95" y="250" fill="%2393C5FD" font-family="sans-serif" font-size="11">Hydraulic Lift Active</text><rect x="250" y="140" width="150" height="200" rx="8" fill="%23065F46" stroke="%2310B981" stroke-width="2"/><text x="270" y="230" fill="%23FFFFFF" font-family="sans-serif" font-size="14" font-weight="bold">WASH BAY 2</text><text x="270" y="250" fill="%23A7F3D0" font-family="sans-serif" font-size="11">Detailing Station</text><rect x="425" y="140" width="150" height="200" rx="8" fill="%237C2D12" stroke="%23F97316" stroke-width="2"/><text x="445" y="230" fill="%23FFFFFF" font-family="sans-serif" font-size="14" font-weight="bold">INSPECTION</text><text x="445" y="250" fill="%23FED7AA" font-family="sans-serif" font-size="11">Tagging Area</text><text x="55" y="395" fill="%2394A3B8" font-family="sans-serif" font-size="12">Site Audit Location: 12.9716° N, 77.5946° E • Timestamped &amp; Stamped</text></svg>`;

const SAMPLE_LICENSE_DATA_URL = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="650" height="420" viewBox="0 0 650 420" fill="none"><rect width="650" height="420" rx="12" fill="%23FFFFFF"/><rect x="20" y="20" width="610" height="380" rx="8" stroke="%230B3C95" stroke-width="3" fill="%23FAFAFA"/><rect x="35" y="35" width="580" height="60" rx="6" fill="%230B3C95"/><text x="55" y="72" fill="%23FFFFFF" font-family="sans-serif" font-size="18" font-weight="bold">GOVERNMENT TRADE &amp; ESTABLISHMENT LICENSE</text><rect x="35" y="115" width="580" height="210" rx="6" fill="%23FFFFFF" stroke="%23E2E8F0"/><text x="55" y="150" fill="%230F172A" font-family="sans-serif" font-size="13" font-weight="bold">LICENSE NUMBER: BLR/TRD/2024/88910</text><text x="55" y="180" fill="%23475569" font-family="sans-serif" font-size="12">Trade Category: Motor Vehicle Maintenance, Detailing &amp; Wash Bays</text><text x="55" y="205" fill="%23475569" font-family="sans-serif" font-size="12">Registration Authority: Municipal Corporation Directorate of Health &amp; Safety</text><text x="55" y="230" fill="%23475569" font-family="sans-serif" font-size="12">Status: Valid &amp; Active • Environmental Compliance: Verified A++</text><circle cx="530" cy="220" r="40" fill="%23059669" fill-opacity="0.1" stroke="%23059669" stroke-width="2"/><text x="500" y="218" fill="%23059669" font-family="sans-serif" font-size="10" font-weight="bold">TRADE</text><text x="495" y="233" fill="%23059669" font-family="sans-serif" font-size="9">VERIFIED</text><line x1="35" y1="345" x2="615" y2="345" stroke="%23CBD5E1"/><text x="35" y="375" fill="%2394A3B8" font-family="sans-serif" font-size="11">Official KYC Verification Document Attached to CarFrnd Dealer File</text></svg>`;

export default function BusinessesTab() {
  const [businesses, setBusinesses] = useState([]);
  const [branches, setBranches] = useState([]);
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);

  // Sub Tab: 'businesses' | 'branches' | 'badges'
  const [subTab, setSubTab] = useState('businesses');
  const [selectedBusinessId, setSelectedBusinessId] = useState('ALL');
  const [search, setSearch] = useState('');

  // Modals
  const [isAddBizModalOpen, setIsAddBizModalOpen] = useState(false);
  const [isAddBranchModalOpen, setIsAddBranchModalOpen] = useState(false);
  const [isIssueBadgeModalOpen, setIsIssueBadgeModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  // Form states
  const [bizForm, setBizForm] = useState({
    legal_name: '',
    display_name: '',
    partner_category: 'Car Wash',
    channel_type: 'Automotive Partner',
    owner_name: '',
    owner_phone: '',
    owner_email: ''
  });

  const [branchForm, setBranchForm] = useState({
    business_id: '',
    branch_name: '',
    branch_type: 'In-Store',
    phone: '',
    address: '',
    pincode: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    zone: 'Bengaluru South',
    branch_manager: '',
    wash_bays: 3,
    dedicated_workers: 4
  });

  // Agreement document uploads for businesses and branches
  const [bizDocs, setBizDocs] = useState({}); // { [bizId]: [docs] }
  const [branchDocs, setBranchDocs] = useState({}); // { [branchId]: [docs] }
  const [bizAgreementDocs, setBizAgreementDocs] = useState([]);
  const [agreementDocs, setAgreementDocs] = useState([]);
  const [docViewModal, setDocViewModal] = useState({ open: false, entityType: 'business', entityId: null, title: '', subtitle: '' });
  const [previewDoc, setPreviewDoc] = useState({ open: false, doc: null, zoom: 1 });
  const bizFileRef = useRef(null);
  const branchFileRef = useRef(null);

  const handleBizFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const newDocs = files.map((file, idx) => ({
      id: `bizdoc-${Date.now()}-${idx}`,
      name: file.name,
      type: file.type,
      size: (file.size / (1024 * 1024)).toFixed(1) + ' MB',
      uploadedAt: new Date().toISOString().split('T')[0],
      url: URL.createObjectURL(file)
    }));
    setBizAgreementDocs(prev => [...prev, ...newDocs]);
    if (bizFileRef.current) bizFileRef.current.value = '';
  };

  const handleRemoveBizNewDoc = (docId) => {
    setBizAgreementDocs(prev => prev.filter(d => d.id !== docId));
  };

  const handleBranchFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const newDocs = files.map((file, idx) => ({
      id: `bdoc-${Date.now()}-${idx}`,
      name: file.name,
      type: file.type,
      size: (file.size / (1024 * 1024)).toFixed(1) + ' MB',
      uploadedAt: new Date().toISOString().split('T')[0],
      url: URL.createObjectURL(file)
    }));
    setAgreementDocs(prev => [...prev, ...newDocs]);
    if (branchFileRef.current) branchFileRef.current.value = '';
  };

  const handleRemoveNewDoc = (docId) => {
    setAgreementDocs(prev => prev.filter(d => d.id !== docId));
  };

  const handleViewEntityDocs = (entityType, entityId, title, subtitle) => {
    setDocViewModal({ open: true, entityType, entityId, title, subtitle });
  };

  const handleAddDocToEntity = (entityType, entityId, files) => {
    const newDocs = Array.from(files).map((file, idx) => ({
      id: `${entityType === 'business' ? 'bizdoc' : 'bdoc'}-${Date.now()}-${idx}`,
      name: file.name,
      type: file.type,
      size: (file.size / (1024 * 1024)).toFixed(1) + ' MB',
      uploadedAt: new Date().toISOString().split('T')[0],
      url: URL.createObjectURL(file)
    }));

    if (entityType === 'business') {
      setBizDocs(prev => ({
        ...prev,
        [entityId]: [...(prev[entityId] || []), ...newDocs]
      }));
    } else {
      setBranchDocs(prev => ({
        ...prev,
        [entityId]: [...(prev[entityId] || []), ...newDocs]
      }));
    }
  };

  const handleDeleteEntityDoc = (entityType, entityId, docId) => {
    if (entityType === 'business') {
      setBizDocs(prev => ({
        ...prev,
        [entityId]: (prev[entityId] || []).filter(d => d.id !== docId)
      }));
    } else {
      setBranchDocs(prev => ({
        ...prev,
        [entityId]: (prev[entityId] || []).filter(d => d.id !== docId)
      }));
    }
  };

  const [badgeForm, setBadgeForm] = useState({
    branch_id: '',
    badge_type: 'Shop-Workshop Vendor',
    product_use_verified: true,
    location_verified: true,
    notes: 'Verified via field representative inspection.'
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Status Confirmation Modal for Businesses & Branches
  const [statusConfirmModal, setStatusConfirmModal] = useState({
    open: false,
    entityType: 'business', // 'business' | 'branch'
    item: null,
    currentStatus: 'Active',
    nextStatus: 'Deactive'
  });

  const handleInitiateBizStatusToggle = (entityType, item) => {
    const rawStatus = (item.status || 'Active').toLowerCase();
    const isActive = rawStatus === 'active';
    const nextStatus = isActive ? 'Deactive' : 'Active';
    setStatusConfirmModal({
      open: true,
      entityType,
      item,
      currentStatus: isActive ? 'Active' : 'Deactive',
      nextStatus
    });
  };

  const handleConfirmBizStatusChange = async () => {
    if (!statusConfirmModal.item) return;
    const { entityType, item, nextStatus } = statusConfirmModal;
    const apiStatus = nextStatus.toLowerCase();
    try {
      const endpoint =
        entityType === 'business'
          ? `${API_ENDPOINTS.businesses}/${item.id}/status`
          : `${API_ENDPOINTS.branches}/${item.id}/status`;
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: apiStatus }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to update status');
      }
      if (entityType === 'business') {
        setBusinesses((prev) => prev.map((b) => (b.id === item.id ? { ...b, status: nextStatus } : b)));
        showToast(`Business "${item.display_name || item.legal_name}" status updated to ${nextStatus}.`);
      } else {
        setBranches((prev) => prev.map((br) => (br.id === item.id ? { ...br, status: nextStatus } : br)));
        showToast(`Branch "${item.branch_name}" status updated to ${nextStatus}.`);
      }
    } catch (err) {
      showToast(err.message || 'Status update failed');
    } finally {
      setStatusConfirmModal({ open: false, entityType: 'business', item: null, currentStatus: 'Active', nextStatus: 'Deactive' });
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [bizRes, brRes, bdgRes] = await Promise.all([
        fetch(API_ENDPOINTS.businesses),
        fetch(API_ENDPOINTS.branches),
        fetch(API_ENDPOINTS.vendorBadges)
      ]);

      if (bizRes.ok) {
        const bData = await bizRes.json();
        setBusinesses(bData.businesses || []);
      }
      if (brRes.ok) {
        const brData = await brRes.json();
        setBranches(brData.branches || []);
      }
      if (bdgRes.ok) {
        const bdData = await bdgRes.json();
        setBadges(bdData.badges || []);
      }
    } catch (err) {
      console.error('Error fetching business directory:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Filtered branches based on selected business
  const displayedBranches = useMemo(() => {
    return branches.filter(b => {
      const matchesBiz = selectedBusinessId === 'ALL' || b.business_id === selectedBusinessId;
      const sTerm = search.toLowerCase();
      const matchesSearch = 
        !sTerm || 
        b.branch_name.toLowerCase().includes(sTerm) ||
        b.business_display_name.toLowerCase().includes(sTerm) ||
        b.branch_code.toLowerCase().includes(sTerm);

      return matchesBiz && matchesSearch;
    });
  }, [branches, selectedBusinessId, search]);

  // Handle Save Business
  const handleSaveBiz = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(API_ENDPOINTS.businesses, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bizForm)
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Created Business: ${data.business.display_name} (${data.business.business_code})`);
        if (bizAgreementDocs.length > 0 && data.business?.id) {
          setBizDocs(prev => ({ ...prev, [data.business.id]: [...bizAgreementDocs] }));
        }
        setBizAgreementDocs([]);
        setIsAddBizModalOpen(false);
        fetchData();
      }
    } catch (err) {
      console.error('Save business error:', err);
    }
  };

  // Handle Save Branch
  const handleSaveBranch = async (e) => {
    e.preventDefault();
    if (!branchForm.business_id) {
      alert('Please select a parent business.');
      return;
    }

    try {
      const res = await fetch(API_ENDPOINTS.businessBranches(branchForm.business_id), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(branchForm)
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`Created Branch: ${data.branch.branch_name} (${data.branch.branch_code})`);
        if (agreementDocs.length > 0 && data.branch?.id) {
          setBranchDocs(prev => ({ ...prev, [data.branch.id]: [...agreementDocs] }));
        }
        setAgreementDocs([]);
        setIsAddBranchModalOpen(false);
        fetchData();
      }
    } catch (err) {
      console.error('Save branch error:', err);
    }
  };

  // Handle Issue Badge
  const handleIssueBadge = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(API_ENDPOINTS.vendorBadges, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(badgeForm)
      });
      if (res.ok) {
        showToast('Official CarFrnd Badge issued!');
        setIsIssueBadgeModalOpen(false);
        fetchData();
      }
    } catch (err) {
      console.error('Badge issue error:', err);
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
          <h1 className="page-title">Businesses, Multi-Branch Outlets & Badges</h1>
          <p className="page-subtitle">
            Enterprise multi-branch hierarchy with consolidated owner roll-ups, capacity bay controls, channel incentive eligibility, and official vendor badge verifications.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="btn-secondary" onClick={fetchData} disabled={loading} title="Refresh records">
            <RefreshCw size={15} className={loading ? 'spin-animation' : ''} />
            <span>Refresh</span>
          </button>
          <button className="btn-primary" onClick={() => setIsAddBizModalOpen(true)}>
            <Building2 size={16} />
            <span>Step 1: Register Business</span>
          </button>
          <button className="btn-secondary" onClick={() => setIsAddBranchModalOpen(true)}>
            <Store size={16} color="#0B3C95" />
            <span>Step 2: Add Branch Outlet</span>
          </button>
          <button className="btn-secondary" onClick={() => setIsIssueBadgeModalOpen(true)}>
            <Award size={16} color="#0B3C95" />
            <span>Step 3: Issue Badge</span>
          </button>
        </div>
      </div>

      {/* Visual Connected Onboarding Pipeline Stepper */}
      <div 
        style={{
          background: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: 14,
          padding: '16px 20px',
          marginBottom: 24,
          boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Partner Setup Pipeline
            </span>
            <span style={{ fontSize: '0.72rem', background: '#F1F5F9', color: '#0B3C95', fontWeight: 800, padding: '2px 8px', borderRadius: 12 }}>
              Step-by-Step Order
            </span>
          </div>
          <span style={{ fontSize: '0.75rem', color: '#94A3B8', fontWeight: 600 }}>
            Click any step to open its form or filter view
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', flexWrap: 'nowrap', overflowX: 'auto', gap: 8, paddingBottom: 4 }}>
          {/* Step 1: Register Business */}
          <div 
            onClick={() => { setSubTab('businesses'); setIsAddBizModalOpen(true); }}
            title="Click to Register Parent Business"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 12, 
              background: subTab === 'businesses' ? '#EFF6FF' : '#F8FAFC', 
              border: subTab === 'businesses' ? '1.5px solid #0B3C95' : '1px solid #E2E8F0',
              padding: '12px 16px',
              borderRadius: 10,
              cursor: 'pointer',
              flex: '1 1 0',
              minWidth: 200,
              transition: 'all 0.2s ease'
            }}
          >
            <div style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: '#0B3C95',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.85rem',
              fontWeight: 900,
              flexShrink: 0
            }}>
              1
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap' }}>
                Register Business
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                Parent company & KYC
              </div>
            </div>
          </div>

          {/* Pipeline Connector Line 1 */}
          <div style={{ display: 'flex', alignItems: 'center', padding: '0 6px', color: '#CBD5E1', flexShrink: 0 }}>
            <div style={{ width: 20, height: 2, background: '#CBD5E1' }} />
            <ArrowRight size={16} color="#94A3B8" />
            <div style={{ width: 20, height: 2, background: '#CBD5E1' }} />
          </div>

          {/* Step 2: Add Branch Outlet */}
          <div 
            onClick={() => { setSubTab('branches'); setIsAddBranchModalOpen(true); }}
            title="Click to Add Branch Outlet"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 12, 
              background: subTab === 'branches' ? '#EFF6FF' : '#F8FAFC', 
              border: subTab === 'branches' ? '1.5px solid #0B3C95' : '1px solid #E2E8F0',
              padding: '12px 16px',
              borderRadius: 10,
              cursor: 'pointer',
              flex: '1 1 0',
              minWidth: 200,
              transition: 'all 0.2s ease'
            }}
          >
            <div style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: '#10B981',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.85rem',
              fontWeight: 900,
              flexShrink: 0
            }}>
              2
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap' }}>
                Add Branch Outlet
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                Physical shop & wash bays
              </div>
            </div>
          </div>

          {/* Pipeline Connector Line 2 */}
          <div style={{ display: 'flex', alignItems: 'center', padding: '0 6px', color: '#CBD5E1', flexShrink: 0 }}>
            <div style={{ width: 20, height: 2, background: '#CBD5E1' }} />
            <ArrowRight size={16} color="#94A3B8" />
            <div style={{ width: 20, height: 2, background: '#CBD5E1' }} />
          </div>

          {/* Step 3: Issue Badge */}
          <div 
            onClick={() => { setSubTab('badges'); setIsIssueBadgeModalOpen(true); }}
            title="Click to Issue Verification Badge"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 12, 
              background: subTab === 'badges' ? '#EFF6FF' : '#F8FAFC', 
              border: subTab === 'badges' ? '1.5px solid #0B3C95' : '1px solid #E2E8F0',
              padding: '12px 16px',
              borderRadius: 10,
              cursor: 'pointer',
              flex: '1 1 0',
              minWidth: 200,
              transition: 'all 0.2s ease'
            }}
          >
            <div style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: '#8B5CF6',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.85rem',
              fontWeight: 900,
              flexShrink: 0
            }}>
              3
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap' }}>
                Issue Official Badge
              </div>
              <div style={{ fontSize: '0.72rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                Field verification & certificate
              </div>
            </div>
          </div>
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
                Parent Businesses
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                {businesses.length}
              </div>
            </div>
            <div className="stat-icon-wrap blue" style={{ width: 40, height: 40, borderRadius: 10, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Building2 size={22} color="#0B3C95" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 700, marginTop: 10 }}>
            {businesses.filter(b => b.kyc_status === 'verified').length} KYC Verified
          </div>
        </div>

        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                Physical Branches
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                {branches.length}
              </div>
            </div>
            <div className="stat-icon-wrap green" style={{ width: 40, height: 40, borderRadius: 10, background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Store size={22} color="#10B981" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 700, marginTop: 10 }}>
            Operational customer service points
          </div>
        </div>

        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                Automotive Partners
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0B3C95', marginTop: 4 }}>
                {businesses.filter(b => b.incentive_eligible).length}
              </div>
            </div>
            <div className="stat-icon-wrap magenta" style={{ width: 40, height: 40, borderRadius: 10, background: '#FDF2F8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={22} color="#FF2B85" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 700, marginTop: 10 }}>
            Incentive-Eligible Partners
          </div>
        </div>

        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                Retail Channels
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                {businesses.filter(b => !b.incentive_eligible).length}
              </div>
            </div>
            <div className="stat-icon-wrap amber" style={{ width: 40, height: 40, borderRadius: 10, background: '#FFFBEB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Layers size={22} color="#F59E0B" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 10 }}>
            Petrol pumps & stores (Retail Margin Only)
          </div>
        </div>
      </div>

      {/* Navigation Subtabs & Filters */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setSubTab('businesses')}
            style={{
              padding: '10px 18px',
              fontSize: '0.9rem',
              fontWeight: 800,
              background: 'transparent',
              border: 'none',
              borderBottom: subTab === 'businesses' ? '3px solid #0B3C95' : '3px solid transparent',
              color: subTab === 'businesses' ? '#0B3C95' : '#64748B',
              cursor: 'pointer'
            }}
          >
            Parent Businesses ({businesses.length})
          </button>
          <button
            onClick={() => setSubTab('branches')}
            style={{
              padding: '10px 18px',
              fontSize: '0.9rem',
              fontWeight: 800,
              background: 'transparent',
              border: 'none',
              borderBottom: subTab === 'branches' ? '3px solid #0B3C95' : '3px solid transparent',
              color: subTab === 'branches' ? '#0B3C95' : '#64748B',
              cursor: 'pointer'
            }}
          >
            Branches & Outlets ({branches.length})
          </button>
          <button
            onClick={() => setSubTab('badges')}
            style={{
              padding: '10px 18px',
              fontSize: '0.9rem',
              fontWeight: 800,
              background: 'transparent',
              border: 'none',
              borderBottom: subTab === 'badges' ? '3px solid #0B3C95' : '3px solid transparent',
              color: subTab === 'badges' ? '#0B3C95' : '#64748B',
              cursor: 'pointer'
            }}
          >
            Official Badges ({badges.length})
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {subTab === 'branches' && (
            <select
              value={selectedBusinessId}
              onChange={(e) => setSelectedBusinessId(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.8rem', background: '#FFF' }}
            >
              <option value="ALL">All Branches (Consolidated)</option>
              {businesses.map(b => (
                <option key={b.id} value={b.id}>{b.display_name} ({b.branches_count || 0} branches)</option>
              ))}
            </select>
          )}

          <div style={{ position: 'relative', width: 220 }}>
            <Search size={15} color="#94A3B8" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search business or branch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', padding: '7px 10px 7px 32px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
            />
          </div>
        </div>
      </div>

      {/* VIEW 1: PARENT BUSINESSES */}
      {subTab === 'businesses' && (
        <div className="dashboard-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Business Code & Name</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Partner Category</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Channel Type & Rule</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Owner Details</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Branches</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Agreements & Docs</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {businesses.map(b => (
                  <tr key={b.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A' }}>{b.display_name}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B', display: 'flex', gap: 6, alignItems: 'center', marginTop: 2 }}>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0B3C95' }}>{b.business_code}</span>
                        <span>•</span>
                        <span>{b.legal_name}</span>
                      </div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A' }}>{b.partner_category}</span>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                        <span style={{
                          display: 'inline-flex',
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          background: b.incentive_eligible ? '#ECFDF5' : '#FFFBEB',
                          color: b.incentive_eligible ? '#065F46' : '#92400E',
                          border: b.incentive_eligible ? '1px solid #A7F3D0' : '1px solid #FDE68A'
                        }}>
                          {b.incentive_eligible ? 'Incentive-Eligible Partner' : 'Retail Margin Only (No Incentive)'}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{b.channel_type}</span>
                      </div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0F172A' }}>{b.owner_name}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{b.owner_phone}</div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <button
                        onClick={() => { setSelectedBusinessId(b.id); setSubTab('branches'); }}
                        style={{
                          background: '#EEF2FF',
                          border: '1px solid #C7D2FE',
                          borderRadius: 6,
                          padding: '3px 8px',
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          color: '#0B3C95',
                          cursor: 'pointer'
                        }}
                      >
                        {b.branches_count || 0} Outlets →
                      </button>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      {(() => {
                        const docs = bizDocs[b.id] || [];
                        return (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <button
                              onClick={() => handleViewEntityDocs('business', b.id, b.display_name, b.business_code)}
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: 6,
                                padding: '6px 12px', borderRadius: 8, fontSize: '0.78rem', fontWeight: 700,
                                border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A',
                                cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
                              }}
                              title="View & Preview Partner Agreements"
                            >
                              <Eye size={14} color="#0B3C95" />
                              <span>View Docs</span>
                              <span style={{ 
                                padding: '1px 7px', borderRadius: 10, fontSize: '0.72rem', fontWeight: 800,
                                background: docs.length > 0 ? '#EFF6FF' : '#F1F5F9',
                                color: docs.length > 0 ? '#1D4ED8' : '#94A3B8'
                              }}>
                                {docs.length}
                              </span>
                            </button>
                            <label
                              style={{
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                width: 30, height: 30, borderRadius: 8, border: '1px solid #CBD5E1',
                                background: '#FFFFFF', cursor: 'pointer', color: '#0B3C95', transition: 'all 0.2s'
                              }}
                              title="Quick Upload Agreement / Photo"
                            >
                              <Upload size={14} />
                              <input
                                type="file"
                                multiple
                                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.rtf,.odt"
                                style={{ display: 'none' }}
                                onChange={(e) => {
                                  if (e.target.files && e.target.files.length > 0) {
                                    handleAddDocToEntity('business', b.id, e.target.files);
                                    showToast(`Added ${e.target.files.length} document(s) to ${b.display_name}`);
                                    e.target.value = '';
                                  }
                                }}
                              />
                            </label>
                          </div>
                        );
                      })()}
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      {(() => {
                        const isActive = (b.status || 'Active').toLowerCase() === 'active';
                        const current = isActive ? 'Active' : 'Deactive';
                        const target = isActive ? 'Deactive' : 'Active';
                        return (
                          <button
                            type="button"
                            onClick={() => handleInitiateBizStatusToggle('business', b)}
                            title={`Click to change status to ${target}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '5px 12px',
                              borderRadius: 20,
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                              border: isActive ? '1px solid #A7F3D0' : '1px solid #FECACA',
                              background: isActive ? '#ECFDF5' : '#FEF2F2',
                              color: isActive ? '#065F46' : '#DC2626',
                              transition: 'all 0.15s ease',
                              boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = 'translateY(-1px)';
                              e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0,0,0,0.1)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'translateY(0)';
                              e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.04)';
                            }}
                          >
                            <span style={{
                              width: 7,
                              height: 7,
                              borderRadius: '50%',
                              background: isActive ? '#10B981' : '#EF4444',
                              boxShadow: isActive ? '0 0 0 2px rgba(16, 185, 129, 0.25)' : '0 0 0 2px rgba(239, 68, 68, 0.25)'
                            }} />
                            <span>{current}</span>
                          </button>
                        );
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: BRANCHES & OUTLETS */}
      {subTab === 'branches' && (
        <div className="dashboard-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Branch Outlet</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Parent Business</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Location & GPS</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Capacity (Bays / Workers)</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Official Badge</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Agreements & Docs</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {displayedBranches.map(br => (
                  <tr key={br.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0F172A' }}>{br.branch_name}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0B3C95' }}>{br.branch_code}</span>
                        <span> • Mgr: {br.branch_manager || 'Manager'}</span>
                      </div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0F172A' }}>{br.business_display_name}</div>
                      <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{br.partner_category}</span>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontSize: '0.78rem', color: '#334155' }}>{br.address}</div>
                      <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: 2 }}>
                        {br.latitude}, {br.longitude} ({br.location_visibility.toUpperCase()})
                      </div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0B3C95' }}>
                        {br.wash_bays || 3} Bays • {br.dedicated_workers || 4} Workers
                      </span>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                        {br.cars_per_hour || 4} cars/hr ({br.slot_interval_minutes || 30}m slots)
                      </div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      {br.active_badge ? (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          background: '#ECFDF5',
                          color: '#065F46'
                        }}>
                          <Award size={13} />
                          <span>{br.active_badge}</span>
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>No Badge Issued</span>
                      )}
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      {(() => {
                        const docs = branchDocs[br.id] || [];
                        return (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <button
                              onClick={() => handleViewEntityDocs('branch', br.id, br.branch_name, br.branch_code)}
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: 6,
                                padding: '6px 12px', borderRadius: 8, fontSize: '0.78rem', fontWeight: 700,
                                border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#0F172A',
                                cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
                              }}
                              title="View & Preview Branch Agreements"
                            >
                              <Eye size={14} color="#0B3C95" />
                              <span>View Docs</span>
                              <span style={{ 
                                padding: '1px 7px', borderRadius: 10, fontSize: '0.72rem', fontWeight: 800,
                                background: docs.length > 0 ? '#EFF6FF' : '#F1F5F9',
                                color: docs.length > 0 ? '#1D4ED8' : '#94A3B8'
                              }}>
                                {docs.length}
                              </span>
                            </button>
                            <label
                              style={{
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                width: 30, height: 30, borderRadius: 8, border: '1px solid #CBD5E1',
                                background: '#FFFFFF', cursor: 'pointer', color: '#0B3C95', transition: 'all 0.2s'
                              }}
                              title="Quick Upload Agreement / Photo"
                            >
                              <Upload size={14} />
                              <input
                                type="file"
                                multiple
                                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.rtf,.odt"
                                style={{ display: 'none' }}
                                onChange={(e) => {
                                  if (e.target.files && e.target.files.length > 0) {
                                    handleAddDocToEntity('branch', br.id, e.target.files);
                                    showToast(`Added ${e.target.files.length} document(s) to ${br.branch_name}`);
                                    e.target.value = '';
                                  }
                                }}
                              />
                            </label>
                          </div>
                        );
                      })()}
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      {(() => {
                        const isActive = (br.status || 'Active').toLowerCase() === 'active';
                        const current = isActive ? 'Active' : 'Deactive';
                        const target = isActive ? 'Deactive' : 'Active';
                        return (
                          <button
                            type="button"
                            onClick={() => handleInitiateBizStatusToggle('branch', br)}
                            title={`Click to change status to ${target}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '5px 12px',
                              borderRadius: 20,
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                              border: isActive ? '1px solid #A7F3D0' : '1px solid #FECACA',
                              background: isActive ? '#ECFDF5' : '#FEF2F2',
                              color: isActive ? '#065F46' : '#DC2626',
                              transition: 'all 0.15s ease',
                              boxShadow: '0 1px 2px rgba(0,0,0,0.04)'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = 'translateY(-1px)';
                              e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0,0,0,0.1)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'translateY(0)';
                              e.currentTarget.style.boxShadow = '0 1px 2px rgba(0,0,0,0.04)';
                            }}
                          >
                            <span style={{
                              width: 7,
                              height: 7,
                              borderRadius: '50%',
                              background: isActive ? '#10B981' : '#EF4444',
                              boxShadow: isActive ? '0 0 0 2px rgba(16, 185, 129, 0.25)' : '0 0 0 2px rgba(239, 68, 68, 0.25)'
                            }} />
                            <span>{current}</span>
                          </button>
                        );
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: OFFICIAL BADGES */}
      {subTab === 'badges' && (
        <div className="dashboard-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Badge Code & Type</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Branch Recipient</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Checklist Verifications</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Issued By</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {badges.map(bd => (
                  <tr key={bd.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Award size={15} color="#0B3C95" />
                        <span>{bd.badge_type}</span>
                      </div>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0B3C95', fontSize: '0.74rem' }}>{bd.badge_code}</span>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0F172A' }}>{bd.branch_name}</div>
                      <span style={{ fontSize: '0.74rem', color: '#64748B' }}>{bd.address}</span>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ display: 'flex', gap: 8, fontSize: '0.74rem' }}>
                        <span style={{ color: bd.product_use_verified ? '#059669' : '#94A3B8', fontWeight: 700 }}>
                          ✓ Product Verification
                        </span>
                        <span>•</span>
                        <span style={{ color: bd.location_verified ? '#059669' : '#94A3B8', fontWeight: 700 }}>
                          ✓ GPS Verified
                        </span>
                      </div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>{bd.issued_by}</span>
                      <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>{new Date(bd.issued_at).toLocaleDateString('en-IN')}</div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <span style={{
                        display: 'inline-flex',
                        padding: '3px 8px',
                        borderRadius: 6,
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        background: '#ECFDF5',
                        color: '#065F46'
                      }}>
                        {bd.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: REGISTER PARENT BUSINESS */}
      {/* ======================================================== */}
      {isAddBizModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 500, padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Register New Parent Business</h3>
              <button className="btn-icon-action" onClick={() => setIsAddBizModalOpen(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleSaveBiz} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Display Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Auto Detailing Studio"
                  value={bizForm.display_name}
                  onChange={(e) => setBizForm({ ...bizForm, display_name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Legal Registered Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Auto Detailing India Pvt Ltd"
                  value={bizForm.legal_name}
                  onChange={(e) => setBizForm({ ...bizForm, legal_name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Partner Category</label>
                  <select
                    value={bizForm.partner_category}
                    onChange={(e) => setBizForm({ ...bizForm, partner_category: e.target.value })}
                    style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  >
                    <option value="Car Wash">Car Wash</option>
                    <option value="Car Detailing">Car Detailing</option>
                    <option value="New Car Dealer">New Car Dealer</option>
                    <option value="Used Car Dealer">Used Car Dealer</option>
                    <option value="Tyre Shop">Tyre Shop</option>
                    <option value="Petrol Pump">Petrol Pump (Retail Channel)</option>
                    <option value="Supermarket">Supermarket (Retail Channel)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Owner Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Managing Director"
                    value={bizForm.owner_name}
                    onChange={(e) => setBizForm({ ...bizForm, owner_name: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Owner Phone *</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 98765 43210"
                    value={bizForm.owner_phone}
                    onChange={(e) => setBizForm({ ...bizForm, owner_phone: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Owner Email</label>
                  <input
                    type="email"
                    placeholder="contact@business.com"
                    value={bizForm.owner_email}
                    onChange={(e) => setBizForm({ ...bizForm, owner_email: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              {/* Agreement Document Upload Section */}
              <div style={{ marginTop: 4, padding: '12px', background: '#F8FAFC', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#334155' }}>Agreement Photos & KYC Documents</div>
                    <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Upload signed partnership deeds, trade license, or photos</div>
                  </div>
                  <label style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', borderRadius: 7,
                    background: '#0B3C95', color: '#FFFFFF', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer'
                  }}>
                    <Upload size={13} />
                    Add Files
                    <input
                      ref={bizFileRef}
                      type="file"
                      multiple
                      accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.rtf,.odt"
                      onChange={handleBizFileUpload}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>

                {bizAgreementDocs.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {bizAgreementDocs.map(doc => (
                      <div key={doc.id} style={{ 
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '8px 10px', borderRadius: 8, background: '#FFFFFF', border: '1px solid #E2E8F0'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          {doc.type.includes('image') ? <Image size={14} color="#FF2B85" /> : <FileText size={14} color="#0B3C95" />}
                          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0F172A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.name}</span>
                          <span style={{ fontSize: '0.7rem', color: '#94A3B8', flexShrink: 0 }}>{doc.size}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveBizNewDoc(doc.id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', padding: 2 }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => { setIsAddBizModalOpen(false); setBizAgreementDocs([]); }}>Cancel</button>
                <button type="submit" className="btn-primary">Register Business</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: ADD BRANCH OUTLET */}
      {/* ======================================================== */}
      {isAddBranchModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 520, padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Add New Physical Branch Outlet</h3>
              <button className="btn-icon-action" onClick={() => setIsAddBranchModalOpen(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleSaveBranch} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Select Parent Business *</label>
                <select
                  required
                  value={branchForm.business_id}
                  onChange={(e) => setBranchForm({ ...branchForm, business_id: e.target.value })}
                  style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                >
                  <option value="">-- Choose Business --</option>
                  {businesses.map(b => (
                    <option key={b.id} value={b.id}>{b.display_name} ({b.business_code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Branch Outlet Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Detailing - Indiranagar Outlet"
                  value={branchForm.branch_name}
                  onChange={(e) => setBranchForm({ ...branchForm, branch_name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Address & Landmark *</label>
                <input
                  type="text"
                  required
                  placeholder="Street, Building, Landmark"
                  value={branchForm.address}
                  onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Branch Type</label>
                  <select
                    value={branchForm.branch_type}
                    onChange={(e) => setBranchForm({ ...branchForm, branch_type: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  >
                    <option value="In-Store">In-Store / Workshop</option>
                    <option value="Home Based">Home-Based / Mobile</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Number of Staff Members</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 4"
                    value={branchForm.dedicated_workers}
                    onChange={(e) => setBranchForm({ ...branchForm, dedicated_workers: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Pincode *</label>
                  <input
                    type="text"
                    required
                    placeholder="560038"
                    value={branchForm.pincode}
                    onChange={(e) => setBranchForm({ ...branchForm, pincode: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Operational Wash Bays</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={branchForm.wash_bays}
                    onChange={(e) => setBranchForm({ ...branchForm, wash_bays: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                  />
                </div>
              </div>

              {/* Agreement Document Upload */}
              <div style={{ padding: '14px 16px', background: '#F8FAFC', borderRadius: 10, border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={16} color="#0B3C95" />
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0F172A' }}>Agreement Documents</span>
                  </div>
                  <label style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 6,
                    background: '#EFF6FF', color: '#0B3C95', fontSize: '0.76rem', fontWeight: 700,
                    cursor: 'pointer', border: '1px solid #BFDBFE'
                  }}>
                    <Upload size={13} />
                    Upload Files
                    <input 
                      ref={branchFileRef}
                      type="file" 
                      multiple 
                      accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.rtf,.odt"
                      onChange={handleBranchFileUpload}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
                <p style={{ fontSize: '0.74rem', color: '#94A3B8', margin: '0 0 8px 0' }}>
                  Upload partnership agreements, shop license, ID proofs (PDF, JPG, PNG)
                </p>
                {agreementDocs.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {agreementDocs.map(doc => (
                      <div key={doc.id} style={{ 
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '8px 10px', borderRadius: 8, background: '#FFFFFF', border: '1px solid #E2E8F0'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          {doc.type.includes('image') ? <Image size={14} color="#FF2B85" /> : <FileText size={14} color="#0B3C95" />}
                          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0F172A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.name}</span>
                          <span style={{ fontSize: '0.7rem', color: '#94A3B8', flexShrink: 0 }}>{doc.size}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveNewDoc(doc.id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', padding: 2 }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => { setIsAddBranchModalOpen(false); setAgreementDocs([]); }}>Cancel</button>
                <button type="submit" className="btn-primary">Create Branch Outlet</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: ISSUE BADGE */}
      {/* ======================================================== */}
      {isIssueBadgeModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 480, padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Award size={20} color="#0B3C95" />
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Issue Official Vendor Badge</h3>
              </div>
              <button className="btn-icon-action" onClick={() => setIsIssueBadgeModalOpen(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleIssueBadge} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Target Branch Outlet</label>
                <select
                  required
                  value={badgeForm.branch_id}
                  onChange={(e) => setBadgeForm({ ...badgeForm, branch_id: e.target.value })}
                  style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                >
                  <option value="">-- Choose Branch --</option>
                  {branches.map(br => (
                    <option key={br.id} value={br.id}>{br.branch_name} ({br.city})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Badge Type</label>
                <select
                  value={['Shop-Workshop Vendor', 'Home-Based Vendor'].includes(badgeForm.badge_type) ? badgeForm.badge_type : 'Other'}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'Other') {
                      setBadgeForm({ ...badgeForm, badge_type: '' });
                    } else {
                      setBadgeForm({ ...badgeForm, badge_type: val });
                    }
                  }}
                  style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                >
                  <option value="Shop-Workshop Vendor">Shop-Workshop Vendor Badge</option>
                  <option value="Home-Based Vendor">Home-Based Vendor Badge</option>
                  <option value="Other">Other (Custom Badge Name)</option>
                </select>
                {!['Shop-Workshop Vendor', 'Home-Based Vendor'].includes(badgeForm.badge_type) && (
                  <input
                    type="text"
                    required
                    placeholder="Enter Custom Badge Name"
                    value={badgeForm.badge_type}
                    onChange={(e) => setBadgeForm({ ...badgeForm, badge_type: e.target.value })}
                    style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem', marginTop: 8 }}
                  />
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px', background: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
                <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={badgeForm.product_use_verified}
                    onChange={(e) => setBadgeForm({ ...badgeForm, product_use_verified: e.target.checked })}
                  />
                  <span>Product Use & Genuine Consumables Verified</span>
                </label>
                <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={badgeForm.location_verified}
                    onChange={(e) => setBadgeForm({ ...badgeForm, location_verified: e.target.checked })}
                  />
                  <span>Location Coordinates & Physical Site Verified</span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setIsIssueBadgeModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Authorize & Issue Badge</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 4: AGREEMENTS & DOCUMENTS MANAGER */}
      {/* ======================================================== */}
      {docViewModal.open && (() => {
        const activeDocs = docViewModal.entityType === 'business' 
          ? (bizDocs[docViewModal.entityId] || []) 
          : (branchDocs[docViewModal.entityId] || []);
        return (
          <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
            <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 620, maxHeight: '90vh', display: 'flex', flexDirection: 'column', padding: '24px', overflow: 'hidden' }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, borderBottom: '1px solid #E2E8F0', paddingBottom: 14 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileText size={20} color="#0B3C95" />
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                      Agreements & Documents
                    </h3>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: 4 }}>
                    <span style={{ fontWeight: 700, color: '#0F172A' }}>{docViewModal.title || 'Partner Entity'}</span>
                    {docViewModal.subtitle ? ` (${docViewModal.subtitle})` : ''}
                    <span style={{ marginLeft: 8, padding: '2px 8px', borderRadius: 6, fontSize: '0.7rem', fontWeight: 700, background: '#EFF6FF', color: '#1D4ED8' }}>
                      {docViewModal.entityType === 'business' ? 'Parent Business' : 'Branch Outlet'}
                    </span>
                  </div>
                </div>
                <button className="btn-icon-action" onClick={() => setDocViewModal({ open: false, entityType: 'business', entityId: null, title: '', subtitle: '' })}>
                  <X size={18} />
                </button>
              </div>

              {/* Upload Drop Area */}
              <div 
                style={{ 
                  border: '2px dashed #CBD5E1', borderRadius: 12, padding: '16px 20px', marginBottom: 16,
                  background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexShrink: 0
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Upload size={20} color="#94A3B8" />
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155' }}>Upload Agreement Photos & Docs</div>
                    <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>PDF, JPG, PNG — Multiple files supported</div>
                  </div>
                </div>
                <label style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8,
                  background: 'linear-gradient(135deg, #0B3C95 0%, #1D4ED8 100%)', color: '#FFFFFF',
                  fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', flexShrink: 0,
                  boxShadow: '0 4px 12px rgba(11, 60, 149, 0.3)'
                }}>
                  <Plus size={14} />
                  Choose Files
                  <input 
                    type="file" 
                    multiple 
                    accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.rtf,.odt"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        handleAddDocToEntity(docViewModal.entityType, docViewModal.entityId, e.target.files);
                        showToast(`Uploaded ${e.target.files.length} document(s)`);
                        e.target.value = '';
                      }
                    }}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              {/* Documents List */}
              <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
                {activeDocs.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {activeDocs.map((doc) => (
                      <div 
                        key={doc.id}
                        style={{ 
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between', 
                          padding: '12px 16px', borderRadius: 12, border: '1px solid #E2E8F0', 
                          background: '#FFFFFF', transition: 'all 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: 1 }}>
                          {/* Visual Thumbnail */}
                          {(() => {
                            const isImg = (doc.type && doc.type.includes('image')) || /\.(png|jpe?g|webp|svg|gif|bmp)$/i.test(doc.name || '');
                            const isPdf = (doc.type && doc.type.includes('pdf')) || /\.pdf$/i.test(doc.name || '');
                            const isXls = /\.(xlsx?|csv)$/i.test(doc.name || '');
                            const isDoc = /\.(docx?|rtf|odt|txt)$/i.test(doc.name || '');

                            if (isImg && doc.url) {
                              return (
                                <div 
                                  onClick={() => setPreviewDoc({ open: true, doc, zoom: 1 })}
                                  style={{ 
                                    width: 46, height: 46, borderRadius: 8, overflow: 'hidden', flexShrink: 0,
                                    cursor: 'pointer', border: '1.5px solid #CBD5E1', boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
                                    background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center'
                                  }}
                                  title="Click to view full preview"
                                >
                                  <img src={doc.url} alt={doc.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                </div>
                              );
                            }

                            if (isPdf) {
                              return (
                                <div 
                                  onClick={() => setPreviewDoc({ open: true, doc, zoom: 1 })}
                                  style={{ 
                                    width: 46, height: 46, borderRadius: 8, flexShrink: 0, cursor: 'pointer',
                                    background: '#FEF2F2', border: '1.5px solid #FECACA',
                                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
                                  }}
                                  title="Click to preview PDF"
                                >
                                  <FileText size={18} color="#DC2626" />
                                  <span style={{ fontSize: '0.6rem', fontWeight: 900, color: '#DC2626', marginTop: 1 }}>PDF</span>
                                </div>
                              );
                            }

                            if (isXls) {
                              return (
                                <div 
                                  onClick={() => setPreviewDoc({ open: true, doc, zoom: 1 })}
                                  style={{ 
                                    width: 46, height: 46, borderRadius: 8, flexShrink: 0, cursor: 'pointer',
                                    background: '#ECFDF5', border: '1.5px solid #A7F3D0',
                                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
                                  }}
                                  title="Click to view spreadsheet info"
                                >
                                  <FileText size={18} color="#059669" />
                                  <span style={{ fontSize: '0.6rem', fontWeight: 900, color: '#059669', marginTop: 1 }}>XLS</span>
                                </div>
                              );
                            }

                            return (
                              <div 
                                onClick={() => setPreviewDoc({ open: true, doc, zoom: 1 })}
                                style={{ 
                                  width: 46, height: 46, borderRadius: 8, flexShrink: 0, cursor: 'pointer',
                                  background: '#EFF6FF', border: '1.5px solid #BFDBFE',
                                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
                                }}
                                title="Click to view document info"
                              >
                                <FileText size={18} color="#2563EB" />
                                <span style={{ fontSize: '0.6rem', fontWeight: 900, color: '#2563EB', marginTop: 1 }}>{isDoc ? 'DOC' : 'FILE'}</span>
                              </div>
                            );
                          })()}

                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div 
                              onClick={() => setPreviewDoc({ open: true, doc, zoom: 1 })}
                              style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'pointer' }}
                              title={doc.name}
                            >
                              {doc.name}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: '#64748B', display: 'flex', gap: 10, marginTop: 3 }}>
                              <span style={{ fontWeight: 600 }}>{doc.size}</span>
                              <span>•</span>
                              <span>Uploaded {doc.uploadedAt}</span>
                              <span>•</span>
                              <span style={{ color: '#059669', fontWeight: 700 }}>Attached</span>
                            </div>
                          </div>
                        </div>

                        {/* Action Buttons: View, Download, Delete */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, marginLeft: 14 }}>
                          <button
                            type="button"
                            onClick={() => setPreviewDoc({ open: true, doc, zoom: 1 })}
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: 6,
                              padding: '7px 14px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 700,
                              background: '#0B3C95', color: '#FFFFFF', border: 'none',
                              cursor: 'pointer', boxShadow: '0 2px 6px rgba(11, 60, 149, 0.25)',
                              transition: 'all 0.15s'
                            }}
                            title="Open Full Document / Photo Viewer"
                          >
                            <Eye size={14} />
                            <span>View</span>
                          </button>

                          {doc.url && (
                            <a 
                              href={doc.url} 
                              download={doc.name}
                              target="_blank" 
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                width: 34, height: 34, borderRadius: 8, border: '1px solid #CBD5E1',
                                background: '#F8FAFC', color: '#334155', cursor: 'pointer', textDecoration: 'none'
                              }}
                              title="Download File"
                            >
                              <Download size={15} />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteEntityDoc(docViewModal.entityType, docViewModal.entityId, doc.id)}
                            style={{
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                              width: 34, height: 34, borderRadius: 8, border: '1px solid #FECACA',
                              background: '#FEF2F2', color: '#DC2626', cursor: 'pointer'
                            }}
                            title="Delete Document"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '36px 20px', color: '#94A3B8' }}>
                    <FileText size={36} color="#CBD5E1" style={{ marginBottom: 10 }} />
                    <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#64748B' }}>No documents uploaded yet</div>
                    <div style={{ fontSize: '0.78rem', color: '#94A3B8', marginTop: 4 }}>Use the upload area above to add agreement photos and files.</div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16, paddingTop: 12, borderTop: '1px solid #F1F5F9' }}>
                <button 
                  type="button" 
                  className="btn-secondary" 
                  onClick={() => setDocViewModal({ open: false, entityType: 'business', entityId: null, title: '', subtitle: '' })}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* MODAL 5: FULL DOCUMENT & IMAGE VIEWER LIGHTBOX */}
      {/* ======================================================== */}
      {previewDoc.open && previewDoc.doc && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999999,
            background: 'rgba(15, 23, 42, 0.85)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20
          }}
          onClick={() => setPreviewDoc({ open: false, doc: null, zoom: 1 })}
        >
          <div 
            style={{
              background: '#FFFFFF',
              borderRadius: 16,
              width: '100%',
              maxWidth: 780,
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 22px',
              borderBottom: '1px solid #E2E8F0',
              background: '#F8FAFC'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: previewDoc.doc.type?.includes('image') ? '#FDF2F8' : '#EFF6FF',
                  border: `1px solid ${previewDoc.doc.type?.includes('image') ? '#FFD6E8' : '#BFDBFE'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {previewDoc.doc.type?.includes('image') ? <Image size={18} color="#FF2B85" /> : <FileText size={18} color="#0B3C95" />}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {previewDoc.doc.name}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748B', display: 'flex', gap: 8, marginTop: 2 }}>
                    <span>{previewDoc.doc.size}</span>
                    <span>•</span>
                    <span>Uploaded {previewDoc.doc.uploadedAt}</span>
                    <span>•</span>
                    <span style={{ color: '#059669', fontWeight: 700 }}>Verified Document</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {previewDoc.doc.type?.includes('image') && (
                  <div style={{ display: 'flex', alignItems: 'center', background: '#FFFFFF', borderRadius: 8, border: '1px solid #CBD5E1', padding: '2px 4px' }}>
                    <button 
                      type="button"
                      onClick={() => setPreviewDoc(prev => ({ ...prev, zoom: Math.max(0.6, prev.zoom - 0.2) }))}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center' }}
                      title="Zoom Out"
                    >
                      <ZoomOut size={15} color="#475569" />
                    </button>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569', minWidth: 36, textAlign: 'center' }}>
                      {Math.round(previewDoc.zoom * 100)}%
                    </span>
                    <button 
                      type="button"
                      onClick={() => setPreviewDoc(prev => ({ ...prev, zoom: Math.min(2.5, prev.zoom + 0.2) }))}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, display: 'flex', alignItems: 'center' }}
                      title="Zoom In"
                    >
                      <ZoomIn size={15} color="#475569" />
                    </button>
                  </div>
                )}

                {previewDoc.doc.url && (
                  <a 
                    href={previewDoc.doc.url} 
                    download={previewDoc.doc.name}
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '0.78rem', textDecoration: 'none' }}
                    title="Download / Open Full File"
                  >
                    <Download size={14} />
                    <span>Download</span>
                  </a>
                )}

                <button 
                  className="btn-icon-action" 
                  onClick={() => setPreviewDoc({ open: false, doc: null, zoom: 1 })}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Body: Preview Canvas */}
            <div style={{
              flex: 1,
              overflow: 'auto',
              background: '#0F172A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 24,
              minHeight: 380
            }}>
              {(() => {
                const isImg = (previewDoc.doc.type && previewDoc.doc.type.includes('image')) || /\.(png|jpe?g|webp|svg|gif|bmp|avif)$/i.test(previewDoc.doc.name || '');
                const isPdf = (previewDoc.doc.type && previewDoc.doc.type.includes('pdf')) || /\.pdf$/i.test(previewDoc.doc.name || '');

                if (isImg && previewDoc.doc.url) {
                  return (
                    <div style={{
                      transition: 'transform 0.15s ease',
                      transform: `scale(${previewDoc.zoom})`,
                      transformOrigin: 'center center',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      maxWidth: '100%'
                    }}>
                      <img 
                        src={previewDoc.doc.url} 
                        alt={previewDoc.doc.name} 
                        style={{
                          maxWidth: '100%',
                          maxHeight: '68vh',
                          borderRadius: 8,
                          boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
                          display: 'block'
                        }}
                      />
                    </div>
                  );
                }

                if (isPdf && previewDoc.doc.url) {
                  return (
                    <iframe 
                      src={previewDoc.doc.url} 
                      title={previewDoc.doc.name} 
                      style={{
                        width: '100%',
                        height: '70vh',
                        border: 'none',
                        borderRadius: 8,
                        background: '#FFFFFF',
                        boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
                      }}
                    />
                  );
                }

                return (
                  <div style={{
                    textAlign: 'center',
                    background: '#1E293B',
                    border: '1px solid #334155',
                    borderRadius: 14,
                    padding: '36px 30px',
                    maxWidth: 440,
                    width: '100%',
                    color: '#FFFFFF',
                    boxShadow: '0 15px 35px rgba(0,0,0,0.4)'
                  }}>
                    <div style={{
                      width: 64,
                      height: 64,
                      borderRadius: 16,
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 16px'
                    }}>
                      <FileText size={32} color="#60A5FA" />
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#FFFFFF', marginBottom: 6, wordBreak: 'break-word' }}>
                      {previewDoc.doc.name}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: 20 }}>
                      Format: {previewDoc.doc.type || 'Document'} • Size: {previewDoc.doc.size}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                      {previewDoc.doc.url && (
                        <a
                          href={previewDoc.doc.url}
                          download={previewDoc.doc.name}
                          className="btn-primary"
                          style={{ padding: '8px 18px', fontSize: '0.84rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                        >
                          <Download size={14} />
                          <span>Download & Open Document</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div style={{
              padding: '12px 22px',
              borderTop: '1px solid #E2E8F0',
              background: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: '#64748B' }}>
                <CheckCircle2 size={15} color="#10B981" />
                <span>Legally binding digital agreement stored in CarFrnd Partner Directory</span>
              </div>
              <button 
                type="button" 
                className="btn-secondary" 
                onClick={() => setPreviewDoc({ open: false, doc: null, zoom: 1 })}
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ============================================ */}
      {/* BUSINESS / BRANCH STATUS CONFIRMATION POPUP MODAL */}
      {/* ============================================ */}
      {statusConfirmModal.open && statusConfirmModal.item && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(5px)',
            WebkitBackdropFilter: 'blur(5px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            animation: 'fadeIn 0.15s ease-out'
          }}
          onClick={() => setStatusConfirmModal({ open: false, entityType: 'business', item: null, currentStatus: 'Active', nextStatus: 'Deactive' })}
        >
          <div 
            style={{
              background: '#FFFFFF',
              borderRadius: 16,
              maxWidth: 480,
              width: '100%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid #E2E8F0',
              overflow: 'hidden'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{
              padding: '24px 24px 18px 24px',
              borderBottom: '1px solid #F1F5F9',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 16
            }}>
              <div style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                background: statusConfirmModal.nextStatus === 'Deactive' ? '#FEF2F2' : '#ECFDF5',
                border: statusConfirmModal.nextStatus === 'Deactive' ? '2px solid #FECACA' : '2px solid #A7F3D0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                {statusConfirmModal.nextStatus === 'Deactive' ? (
                  <AlertTriangle size={24} color="#DC2626" />
                ) : (
                  <CheckCircle2 size={24} color="#059669" />
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0F172A' }}>
                  {statusConfirmModal.nextStatus === 'Deactive'
                    ? `Deactivate ${statusConfirmModal.entityType === 'business' ? 'Partner Business' : 'Branch Outlet'}?`
                    : `Activate ${statusConfirmModal.entityType === 'business' ? 'Partner Business' : 'Branch Outlet'}?`}
                </h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: '#64748B' }}>
                  Update live operational status across CarFrnd partner network.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStatusConfirmModal({ open: false, entityType: 'business', item: null, currentStatus: 'Active', nextStatus: 'Deactive' })}
                style={{
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  padding: 4,
                  color: '#94A3B8',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Target Details Card */}
            <div style={{ padding: '20px 24px' }}>
              <div style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: 12,
                padding: '14px 16px',
                marginBottom: 16
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0F172A' }}>
                      {statusConfirmModal.entityType === 'business' 
                        ? (statusConfirmModal.item.display_name || statusConfirmModal.item.legal_name)
                        : statusConfirmModal.item.branch_name}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0B3C95' }}>
                        {statusConfirmModal.entityType === 'business' ? statusConfirmModal.item.business_code : statusConfirmModal.item.branch_code}
                      </span>
                      <span>•</span>
                      <span>{statusConfirmModal.entityType === 'business' ? (statusConfirmModal.item.partner_category || 'Automotive') : statusConfirmModal.item.city}</span>
                    </div>
                  </div>
                  <span style={{
                    padding: '3px 8px',
                    borderRadius: 6,
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    background: '#EEF2FF',
                    color: '#0B3C95'
                  }}>
                    {statusConfirmModal.entityType === 'business' ? 'Business' : 'Branch'}
                  </span>
                </div>

                {/* Transition Pill View */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                  padding: '10px 14px',
                  background: '#FFFFFF',
                  borderRadius: 8,
                  border: '1px solid #E2E8F0'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 700, color: statusConfirmModal.currentStatus === 'Active' ? '#059669' : '#DC2626' }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: statusConfirmModal.currentStatus === 'Active' ? '#10B981' : '#EF4444' }} />
                    <span>Current: {statusConfirmModal.currentStatus}</span>
                  </div>
                  <ArrowRight size={16} color="#94A3B8" />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 800, color: statusConfirmModal.nextStatus === 'Active' ? '#059669' : '#DC2626' }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: statusConfirmModal.nextStatus === 'Active' ? '#10B981' : '#EF4444' }} />
                    <span>New: {statusConfirmModal.nextStatus}</span>
                  </div>
                </div>
              </div>

              {/* Warning Notice */}
              <div style={{
                padding: '12px 14px',
                borderRadius: 8,
                background: statusConfirmModal.nextStatus === 'Deactive' ? '#FFFBEB' : '#ECFDF5',
                border: statusConfirmModal.nextStatus === 'Deactive' ? '1px solid #FDE68A' : '1px solid #A7F3D0',
                color: statusConfirmModal.nextStatus === 'Deactive' ? '#92400E' : '#065F46',
                fontSize: '0.8rem',
                lineHeight: 1.45
              }}>
                {statusConfirmModal.nextStatus === 'Deactive' ? (
                  <>
                    <strong>Warning:</strong> Deactivating will suspend tag issuance, QR scanner verification, and promotional dealer incentives for this entity until reactivated.
                  </>
                ) : (
                  <>
                    <strong>Action:</strong> Activating will restore full operations, active customer booking routing, and verification status immediately.
                  </>
                )}
              </div>
            </div>

            {/* Actions */}
            <div style={{
              padding: '14px 24px',
              borderTop: '1px solid #E2E8F0',
              background: '#F8FAFC',
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 12
            }}>
              <button
                type="button"
                onClick={() => setStatusConfirmModal({ open: false, entityType: 'business', item: null, currentStatus: 'Active', nextStatus: 'Deactive' })}
                style={{
                  padding: '9px 16px',
                  borderRadius: 8,
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#475569',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBizStatusChange}
                style={{
                  padding: '9px 18px',
                  borderRadius: 8,
                  fontSize: '0.84rem',
                  fontWeight: 800,
                  border: 'none',
                  background: statusConfirmModal.nextStatus === 'Deactive' ? '#DC2626' : '#059669',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  boxShadow: statusConfirmModal.nextStatus === 'Deactive' ? '0 2px 4px rgba(220, 38, 38, 0.3)' : '0 2px 4px rgba(5, 150, 105, 0.3)'
                }}
              >
                <Check size={16} />
                <span>{statusConfirmModal.nextStatus === 'Deactive' ? 'Confirm & Deactivate' : 'Confirm & Activate'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
