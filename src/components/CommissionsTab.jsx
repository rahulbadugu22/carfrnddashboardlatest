import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  IndianRupee,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
  Search,
  RefreshCw,
  RotateCcw,
  Check,
  X,
  FileText,
  Wallet,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  Plus,
  Printer,
  ExternalLink,
  Eye,
  Percent,
  Store,
  Car,
  Wrench,
  ArrowUpRight,
  ArrowDownLeft,
  Sliders,
  Users,
  CreditCard,
  Send
} from 'lucide-react';
import { API_ENDPOINTS, getAuthHeaders } from '../config/api';

export default function CommissionsTab() {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  // Sub-tab: 'ledger' | 'partners' | 'rules'
  const [activeTab, setActiveTab] = useState('ledger');

  // Overview stats
  const [stats, setStats] = useState({
    totalDisbursed: 0,
    pendingPayable: 0,
    totalRefunds: 0,
    partnerCount: 0,
    totalTransactions: 0
  });

  // Data lists
  const [payouts, setPayouts] = useState([]);
  const [partners, setPartners] = useState([]);
  const [rules, setRules] = useState([]);

  // Filters for ledger
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState(null);
  const [editingRule, setEditingRule] = useState(null);

  // New Payout Form state
  const [payoutFormData, setPayoutFormData] = useState({
    payout_type: 'dealer_commission',
    beneficiary_type: 'dealer',
    beneficiary_id: '',
    beneficiary_name: '',
    beneficiary_phone: '',
    beneficiary_account: '',
    amount: '',
    commission_percent: '15.00',
    service_reference: '',
    transfer_mode: 'Bank Transfer (NEFT/IMPS)',
    transaction_utr: '',
    status: 'completed',
    notes: '',
    disbursed_by: 'Super Admin'
  });

  // Rule Form state
  const [ruleFormData, setRuleFormData] = useState({
    name: '',
    target_type: 'dealer',
    commission_percent: '15.00',
    applies_to_service: 'all_services',
    description: '',
    is_active: true
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3800);
  };

  // Fetch all commission data from backend
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const headers = getAuthHeaders();
      const [statsRes, payoutsRes, partnersRes, rulesRes] = await Promise.all([
        fetch(API_ENDPOINTS.commissionStats, { headers }).catch(() => null),
        fetch(API_ENDPOINTS.commissionPayouts, { headers }).catch(() => null),
        fetch(API_ENDPOINTS.commissionPartners, { headers }).catch(() => null),
        fetch(API_ENDPOINTS.commissionRules, { headers }).catch(() => null)
      ]);

      if (statsRes && statsRes.ok) {
        const sData = await statsRes.json();
        if (sData.success && sData.stats) setStats(sData.stats);
      }
      if (payoutsRes && payoutsRes.ok) {
        const pData = await payoutsRes.json();
        if (pData.success && pData.payouts) setPayouts(pData.payouts);
      }
      if (partnersRes && partnersRes.ok) {
        const partData = await partnersRes.json();
        if (partData.success && partData.partners) setPartners(partData.partners);
      }
      if (rulesRes && rulesRes.ok) {
        const rData = await rulesRes.json();
        if (rData.success && rData.rules) setRules(rData.rules);
      }
    } catch (err) {
      console.error('Failed to load commission data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Open Payout Modal pre-filled for a specific partner
  const handleOpenDisburseForPartner = (partner) => {
    const isDealer = partner.partner_type === 'dealer';
    const amountVal = partner.payable_balance > 0 ? partner.payable_balance : (partner.commission_earned || 500);

    setPayoutFormData({
      payout_type: isDealer ? 'dealer_commission' : 'vendor_commission',
      beneficiary_type: partner.partner_type,
      beneficiary_id: partner.partner_id || '',
      beneficiary_name: partner.partner_name || '',
      beneficiary_phone: partner.phone || '',
      beneficiary_account: partner.bank_details || '',
      amount: String(amountVal),
      commission_percent: String(partner.commission_percent || '15.00'),
      service_reference: `Recurring services by ${partner.assigned_customers_count || 1} assigned customer(s)`,
      transfer_mode: 'Bank Transfer (NEFT/IMPS)',
      transaction_utr: `UTR-CF-${Date.now().toString().slice(-8)}`,
      status: 'completed',
      notes: `Payout disburse for ${partner.partner_name} based on ${partner.commission_percent}% customer service share`,
      disbursed_by: 'Super Admin'
    });
    setIsPayoutModalOpen(true);
  };

  // Open Blank Payout Modal
  const handleOpenNewTransfer = (defaultType = 'dealer_commission') => {
    setPayoutFormData({
      payout_type: defaultType,
      beneficiary_type: defaultType === 'dealer_commission' ? 'dealer' : defaultType === 'vendor_commission' ? 'vendor' : defaultType === 'customer_refund' ? 'customer' : 'partner',
      beneficiary_id: '',
      beneficiary_name: '',
      beneficiary_phone: '',
      beneficiary_account: '',
      amount: '',
      commission_percent: defaultType === 'customer_refund' ? '0.00' : '15.00',
      service_reference: defaultType === 'customer_refund' ? 'Cancellation / Service refund' : 'Periodic tagged customer service commission',
      transfer_mode: 'Bank Transfer (NEFT/IMPS)',
      transaction_utr: `UTR-CF-${Date.now().toString().slice(-8)}`,
      status: 'completed',
      notes: '',
      disbursed_by: 'Super Admin'
    });
    setIsPayoutModalOpen(true);
  };

  // Beneficiary Selection dropdown helper
  const handleBeneficiarySelect = (e) => {
    const selectedId = e.target.value;
    if (!selectedId) return;

    const partner = partners.find(p => p.partner_id === selectedId);
    if (partner) {
      const isDealer = partner.partner_type === 'dealer';
      setPayoutFormData(prev => ({
        ...prev,
        beneficiary_id: partner.partner_id,
        beneficiary_name: partner.partner_name,
        beneficiary_phone: partner.phone || '',
        beneficiary_account: partner.bank_details || '',
        beneficiary_type: partner.partner_type,
        payout_type: isDealer ? 'dealer_commission' : 'vendor_commission',
        commission_percent: String(partner.commission_percent || '15.00'),
        amount: partner.payable_balance > 0 ? String(partner.payable_balance) : prev.amount
      }));
    }
  };

  // Submit Payout Transfer or Refund
  const handleSubmitPayout = async (e) => {
    e.preventDefault();
    if (!payoutFormData.beneficiary_name || !payoutFormData.amount) {
      alert('Please provide Beneficiary Name and Amount.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(API_ENDPOINTS.commissionPayouts, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payoutFormData)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`Money Disbursed: ₹${Number(payoutFormData.amount).toLocaleString()} to ${payoutFormData.beneficiary_name}`);
        setIsPayoutModalOpen(false);
        fetchData();
      } else {
        alert(data.error || 'Failed to record payout transfer.');
      }
    } catch (err) {
      console.error('Submit payout error:', err);
      alert('Network error while processing transfer.');
    } finally {
      setSubmitting(false);
    }
  };

  // Open Edit Rule Modal
  const handleOpenEditRule = (rule) => {
    setEditingRule(rule);
    setRuleFormData({
      name: rule.name,
      target_type: rule.target_type,
      commission_percent: String(rule.commission_percent),
      applies_to_service: rule.applies_to_service,
      description: rule.description || '',
      is_active: rule.is_active
    });
    setIsRuleModalOpen(true);
  };

  // Open New Rule Modal
  const handleOpenNewRule = () => {
    setEditingRule(null);
    setRuleFormData({
      name: '',
      target_type: 'all',
      commission_percent: '15.00',
      applies_to_service: 'all_services',
      description: '',
      is_active: true
    });
    setIsRuleModalOpen(true);
  };

  // Submit Commission Rule
  const handleSubmitRule = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = editingRule
        ? API_ENDPOINTS.commissionRuleById(editingRule.id)
        : API_ENDPOINTS.commissionRules;
      const method = editingRule ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(ruleFormData)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(editingRule ? 'Commission rule updated successfully.' : 'New commission rule added.');
        setIsRuleModalOpen(false);
        fetchData();
      } else {
        alert(data.error || 'Failed to save rule.');
      }
    } catch (err) {
      console.error('Submit rule error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // View Voucher Details
  const handleViewVoucher = (payout) => {
    setSelectedVoucher(payout);
    setIsVoucherModalOpen(true);
  };

  // Filtered Payouts list
  const filteredPayouts = useMemo(() => {
    return payouts.filter(p => {
      // Type filter
      if (typeFilter !== 'ALL' && p.payout_type !== typeFilter) return false;
      // Status filter
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      // Search filter
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchCode = (p.payout_code || '').toLowerCase().includes(q);
        const matchName = (p.beneficiary_name || '').toLowerCase().includes(q);
        const matchUtr = (p.transaction_utr || '').toLowerCase().includes(q);
        const matchRef = (p.service_reference || '').toLowerCase().includes(q);
        if (!matchCode && !matchName && !matchUtr && !matchRef) return false;
      }
      return true;
    });
  }, [payouts, typeFilter, statusFilter, searchTerm]);

  // Type badge renderer
  const renderTypeBadge = (type) => {
    switch (type) {
      case 'dealer_commission':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#EFF6FF', color: '#1D4ED8', padding: '3px 8px', borderRadius: 6, fontSize: '0.73rem', fontWeight: 700, border: '1px solid #BFDBFE' }}>
            <Building2 size={12} />
            Dealer Commission
          </span>
        );
      case 'vendor_commission':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#F5F3FF', color: '#6D28D9', padding: '3px 8px', borderRadius: 6, fontSize: '0.73rem', fontWeight: 700, border: '1px solid #DDD6FE' }}>
            <Store size={12} />
            Vendor Commission
          </span>
        );
      case 'customer_refund':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#FFF1F2', color: '#BE123C', padding: '3px 8px', borderRadius: 6, fontSize: '0.73rem', fontWeight: 700, border: '1px solid #FECDD3' }}>
            <RotateCcw size={12} />
            Customer Refund
          </span>
        );
      case 'partner_transfer':
      default:
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#ECFDF5', color: '#047857', padding: '3px 8px', borderRadius: 6, fontSize: '0.73rem', fontWeight: 700, border: '1px solid #A7F3D0' }}>
            <ArrowUpRight size={12} />
            Direct Transfer
          </span>
        );
    }
  };

  // Status badge renderer
  const renderStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#ECFDF5', color: '#065F46', padding: '3px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700 }}>
            <CheckCircle2 size={12} color="#10B981" />
            Completed
          </span>
        );
      case 'processing':
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#FFFBEB', color: '#B45309', padding: '3px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700 }}>
            <Clock size={12} color="#F59E0B" />
            Processing
          </span>
        );
      case 'scheduled':
      default:
        return (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#F1F5F9', color: '#475569', padding: '3px 8px', borderRadius: 6, fontSize: '0.72rem', fontWeight: 700 }}>
            <Calendar size={12} color="#64748B" />
            Scheduled
          </span>
        );
    }
  };

  return (
    <div style={{ paddingBottom: 40 }}>
      {/* Toast Notification */}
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
          borderLeft: '4px solid #10B981',
          animation: 'slideIn 0.2s ease-out'
        }}>
          <CheckCircle2 size={18} color="#10B981" />
          <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{toastMsg}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="page-header-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <h1 className="page-title" style={{ margin: 0, fontSize: '1.65rem', fontWeight: 900, color: '#0F172A' }}>
              Commissions, Partner Payouts & Refunds
            </h1>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0B3C95', background: '#EEF2FF', padding: '3px 8px', borderRadius: 6, border: '1px solid #C7D2FE' }}>
              Super Admin Gate
            </span>
          </div>
          <p className="page-subtitle" style={{ margin: 0, fontSize: '0.86rem', color: '#64748B' }}>
            Percentage-based recurring revenue share for Dealers & Vendors on services taken by assigned customers, partner bank transfers, and customer refunds.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn-secondary" onClick={fetchData} disabled={loading} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 15px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', cursor: 'pointer', fontWeight: 700, fontSize: '0.83rem', color: '#334155' }}>
            <RefreshCw size={15} className={loading ? 'spin-animation' : ''} />
            <span>Refresh</span>
          </button>
          <button className="btn-secondary" onClick={() => handleOpenNewTransfer('customer_refund')} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 15px', borderRadius: 8, border: '1px solid #FECDD3', background: '#FFF1F2', cursor: 'pointer', fontWeight: 700, fontSize: '0.83rem', color: '#BE123C' }}>
            <RotateCcw size={15} color="#BE123C" />
            <span>Customer Refund</span>
          </button>
          <button className="btn-primary" onClick={() => handleOpenNewTransfer('dealer_commission')} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #FF2B85 0%, #D81B60 100%)', color: '#FFFFFF', cursor: 'pointer', fontWeight: 800, fontSize: '0.85rem', boxShadow: '0 4px 12px rgba(255, 43, 133, 0.25)' }}>
            <Send size={15} />
            <span>Initiate Payout Transfer</span>
          </button>
        </div>
      </div>

      {/* Compliance / Logic Banner */}
      <div style={{
        background: '#F0FDF4',
        border: '1px solid #BBF7D0',
        borderRadius: 10,
        padding: '12px 18px',
        marginBottom: 20,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShieldCheck size={20} color="#15803D" />
          <div style={{ fontSize: '0.82rem', color: '#166534' }}>
            <strong>Assigned Customer Commission Logic:</strong> Whenever a vehicle owner tagged by an Authorized Dealer or Service Vendor completes any car wash, detailing, or periodic service, the partner earns configured percentage revenue share (e.g. 15% - 20%). Disburse instantly via Bank NEFT, IMPS or UPI.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 800, background: '#DCFCE7', color: '#15803D', padding: '3px 8px', borderRadius: 4 }}>
            RBAC Protected: module:commissions
          </span>
        </div>
      </div>

      {/* Top 4 KPI Metrics */}
      <div 
        className="stat-grid" 
        style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', 
          gap: 16, 
          marginBottom: 24 
        }}
      >
        {/* Card 1: Total Disbursed */}
        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Commission Disbursed
              </span>
              <div className="stat-value" style={{ fontSize: '1.85rem', fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                ₹{Number(stats.totalDisbursed || 0).toLocaleString()}
              </div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #E0E7FF' }}>
              <IndianRupee size={22} color="#0B3C95" />
            </div>
          </div>
          <div style={{ fontSize: '0.76rem', color: '#10B981', fontWeight: 700, marginTop: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
            <CheckCircle2 size={13} color="#10B981" />
            <span>Paid to Authorized Dealers & Vendors</span>
          </div>
        </div>

        {/* Card 2: Pending Payable Balance */}
        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Pending Payable
              </span>
              <div className="stat-value" style={{ fontSize: '1.85rem', fontWeight: 900, color: '#D97706', marginTop: 4 }}>
                ₹{Number(stats.pendingPayable || 0).toLocaleString()}
              </div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #FDE68A' }}>
              <Wallet size={22} color="#B45309" />
            </div>
          </div>
          <div style={{ fontSize: '0.76rem', color: '#B45309', fontWeight: 700, marginTop: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Clock size={13} color="#B45309" />
            <span>Accrued on completed services</span>
          </div>
        </div>

        {/* Card 3: Customer Refunds */}
        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Customer Refunds
              </span>
              <div className="stat-value" style={{ fontSize: '1.85rem', fontWeight: 900, color: '#E11D48', marginTop: 4 }}>
                ₹{Number(stats.totalRefunds || 0).toLocaleString()}
              </div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: '#FFF1F2', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #FECDD3' }}>
              <RotateCcw size={22} color="#E11D48" />
            </div>
          </div>
          <div style={{ fontSize: '0.76rem', color: '#BE123C', fontWeight: 700, marginTop: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
            <ShieldCheck size={13} color="#BE123C" />
            <span>Disbursed back to vehicle owners</span>
          </div>
        </div>

        {/* Card 4: Active Outlets Count */}
        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Commissioned Outlets
              </span>
              <div className="stat-value" style={{ fontSize: '1.85rem', fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                {stats.partnerCount || partners.length}
              </div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #DDD6FE' }}>
              <Store size={22} color="#7C3AED" />
            </div>
          </div>
          <div style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 700, marginTop: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Users size={13} color="#64748B" />
            <span>{stats.totalTransactions || payouts.length} total transfers recorded</span>
          </div>
        </div>
      </div>

      {/* Sub-Tab Navigation Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '2px solid #E2E8F0',
        marginBottom: 20,
        gap: 12,
        flexWrap: 'wrap'
      }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            onClick={() => setActiveTab('ledger')}
            style={{
              padding: '10px 18px',
              border: 'none',
              background: 'transparent',
              fontSize: '0.88rem',
              fontWeight: 800,
              cursor: 'pointer',
              color: activeTab === 'ledger' ? '#0B3C95' : '#64748B',
              borderBottom: activeTab === 'ledger' ? '3px solid #0B3C95' : '3px solid transparent',
              marginBottom: -2,
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <Wallet size={16} />
            <span>Payouts & Transfers Ledger ({filteredPayouts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('partners')}
            style={{
              padding: '10px 18px',
              border: 'none',
              background: 'transparent',
              fontSize: '0.88rem',
              fontWeight: 800,
              cursor: 'pointer',
              color: activeTab === 'partners' ? '#0B3C95' : '#64748B',
              borderBottom: activeTab === 'partners' ? '3px solid #0B3C95' : '3px solid transparent',
              marginBottom: -2,
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <Store size={16} />
            <span>Partner Commission & Customer Roster ({partners.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('rules')}
            style={{
              padding: '10px 18px',
              border: 'none',
              background: 'transparent',
              fontSize: '0.88rem',
              fontWeight: 800,
              cursor: 'pointer',
              color: activeTab === 'rules' ? '#0B3C95' : '#64748B',
              borderBottom: activeTab === 'rules' ? '3px solid #0B3C95' : '3px solid transparent',
              marginBottom: -2,
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}
          >
            <Percent size={16} />
            <span>Percentage Rules Config ({rules.length})</span>
          </button>
        </div>

        {activeTab === 'rules' && (
          <button
            className="btn-primary"
            onClick={handleOpenNewRule}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 8, fontSize: '0.8rem', fontWeight: 800, marginBottom: 8 }}
          >
            <Plus size={14} />
            <span>Add Service Percentage Rule</span>
          </button>
        )}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: PAYOUTS & MONEY TRANSFERS LEDGER */}
      {/* ========================================================================= */}
      {activeTab === 'ledger' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          {/* Filter Bar */}
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, background: '#F8FAFC' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 260 }}>
              <div style={{ position: 'relative', width: '100%', maxWidth: 360 }}>
                <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Search voucher code, beneficiary name, UTR..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 36px',
                    borderRadius: 8,
                    border: '1px solid #CBD5E1',
                    fontSize: '0.84rem',
                    background: '#FFFFFF'
                  }}
                />
              </div>

              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748B', fontSize: '0.78rem', fontWeight: 700 }}
                >
                  Clear
                </button>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem', fontWeight: 700, color: '#334155', background: '#FFFFFF' }}
              >
                <option value="ALL">All Payout Types</option>
                <option value="dealer_commission">Dealer Commissions</option>
                <option value="vendor_commission">Vendor Commissions</option>
                <option value="customer_refund">Customer Refunds</option>
                <option value="partner_transfer">Direct Partner Transfers</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.82rem', fontWeight: 700, color: '#334155', background: '#FFFFFF' }}
              >
                <option value="ALL">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="processing">Processing</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569', fontWeight: 800, textTransform: 'uppercase', fontSize: '0.74rem', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '14px 18px' }}>Payout Code & Date</th>
                  <th style={{ padding: '14px 18px' }}>Beneficiary & Details</th>
                  <th style={{ padding: '14px 18px' }}>Type & Commission</th>
                  <th style={{ padding: '14px 18px' }}>Transfer Mode & UTR</th>
                  <th style={{ padding: '14px 18px', textAlign: 'right' }}>Amount (₹)</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center' }}>Status</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center' }}>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayouts.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: 48, textAlign: 'center', color: '#64748B' }}>
                      <AlertCircle size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto' }} />
                      <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#1E293B' }}>No Payout Transfers Found</div>
                      <p style={{ margin: '4px 0 14px 0', fontSize: '0.82rem' }}>No disbursement or refund records match the selected filter criteria.</p>
                      <button className="btn-secondary" onClick={() => { setTypeFilter('ALL'); setStatusFilter('ALL'); setSearchTerm(''); }}>
                        Reset Filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredPayouts.map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid #F1F5F9', transition: 'background 0.15s' }} className="table-row-hover">
                      {/* Code & Date */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 800, color: '#0B3C95', fontFamily: 'monospace', fontSize: '0.86rem' }}>
                          {p.payout_code}
                        </div>
                        <div style={{ fontSize: '0.73rem', color: '#64748B', marginTop: 2 }}>
                          {new Date(p.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      {/* Beneficiary */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 800, color: '#0F172A' }}>
                          {p.beneficiary_name}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>{p.beneficiary_phone || 'No phone'}</span>
                          {p.beneficiary_account && (
                            <>
                              <span>•</span>
                              <span style={{ fontFamily: 'monospace', color: '#475569' }}>{p.beneficiary_account}</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* Type & Share */}
                      <td style={{ padding: '14px 18px' }}>
                        <div>{renderTypeBadge(p.payout_type)}</div>
                        <div style={{ fontSize: '0.73rem', color: '#64748B', marginTop: 4 }}>
                          {p.commission_percent ? `${p.commission_percent}% commission` : 'Flat payout'}
                          {p.service_reference && ` • ${p.service_reference}`}
                        </div>
                      </td>

                      {/* Transfer Mode & UTR */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 700, color: '#334155' }}>
                          {p.transfer_mode}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B', fontFamily: 'monospace', marginTop: 2 }}>
                          {p.transaction_utr || 'Direct Portal Disburse'}
                        </div>
                      </td>

                      {/* Amount */}
                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ fontWeight: 900, fontSize: '0.96rem', color: p.payout_type === 'customer_refund' ? '#E11D48' : '#0B3C95' }}>
                          ₹{Number(p.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>
                          Disbursed by {p.disbursed_by || 'Admin'}
                        </div>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                        {renderStatusBadge(p.status)}
                      </td>

                      {/* Receipt Action */}
                      <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                        <button
                          onClick={() => handleViewVoucher(p)}
                          style={{
                            padding: '5px 10px',
                            borderRadius: 6,
                            border: '1px solid #CBD5E1',
                            background: '#FFFFFF',
                            color: '#0B3C95',
                            fontSize: '0.74rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                        >
                          <Eye size={13} />
                          <span>Voucher</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: PARTNER COMMISSION & ASSIGNED CUSTOMERS ROSTER */}
      {/* ========================================================================= */}
      {activeTab === 'partners' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0F172A' }}>
                Dealers & Vendors Recurring Service Commission Ledger
              </h3>
              <p style={{ margin: '3px 0 0 0', fontSize: '0.78rem', color: '#64748B' }}>
                Tracks customers bound to each partner via QR stickers. Whenever these customers book services in future, commission accrues automatically.
              </p>
            </div>
            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#0B3C95', background: '#EEF2FF', padding: '4px 10px', borderRadius: 6 }}>
              {partners.length} Registered Outlets Active
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569', fontWeight: 800, textTransform: 'uppercase', fontSize: '0.74rem', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '14px 18px' }}>Outlet Name & Channel</th>
                  <th style={{ padding: '14px 18px' }}>Contact & Bank Info</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center' }}>Tagged Customers</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center' }}>Completed Services</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center' }}>Commission Rate</th>
                  <th style={{ padding: '14px 18px', textAlign: 'right' }}>Total Earned</th>
                  <th style={{ padding: '14px 18px', textAlign: 'right' }}>Pending Payable</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center' }}>Admin Action</th>
                </tr>
              </thead>
              <tbody>
                {partners.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>
                      No registered partners found. Onboard dealers or vendors to track recurring customer service commissions.
                    </td>
                  </tr>
                ) : (
                  partners.map(part => (
                    <tr key={part.partner_id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      {/* Name & Type */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.88rem' }}>
                          {part.partner_name}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          {part.partner_type === 'dealer' ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#EFF6FF', color: '#1D4ED8', padding: '2px 6px', borderRadius: 4, fontSize: '0.68rem', fontWeight: 800 }}>
                              <Building2 size={11} /> Authorized Dealer
                            </span>
                          ) : (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#F5F3FF', color: '#6D28D9', padding: '2px 6px', borderRadius: 4, fontSize: '0.68rem', fontWeight: 800 }}>
                              <Store size={11} /> Service Vendor
                            </span>
                          )}
                          <span style={{ marginLeft: 6, fontSize: '0.72rem', color: '#64748B' }}>
                            {part.city || 'Hyderabad'}
                          </span>
                        </div>
                      </td>

                      {/* Contact & Bank */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ color: '#334155', fontWeight: 700 }}>
                          {part.phone || '—'}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2, fontFamily: 'monospace' }}>
                          {part.bank_details || 'UPI/Account on file'}
                        </div>
                      </td>

                      {/* Tagged Customers */}
                      <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: '#ECFDF5', color: '#047857', padding: '4px 8px', borderRadius: 6, fontWeight: 800 }}>
                          <Users size={13} />
                          {part.assigned_customers_count} Cars
                        </span>
                      </td>

                      {/* Completed Services */}
                      <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                        <span style={{ fontWeight: 800, color: '#1E293B' }}>
                          {part.completed_services_count} Services
                        </span>
                        <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>
                          Vol: ₹{Number(part.total_service_value || 0).toLocaleString()}
                        </div>
                      </td>

                      {/* Commission Rate */}
                      <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                        <span style={{ fontWeight: 900, color: '#0B3C95', background: '#EEF2FF', padding: '4px 8px', borderRadius: 6 }}>
                          {part.commission_percent}%
                        </span>
                      </td>

                      {/* Total Earned */}
                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ fontWeight: 800, color: '#0F172A' }}>
                          ₹{Number(part.commission_earned || 0).toLocaleString()}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#10B981' }}>
                          Paid: ₹{Number(part.commission_paid || 0).toLocaleString()}
                        </div>
                      </td>

                      {/* Pending Payable */}
                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ fontWeight: 900, fontSize: '0.94rem', color: part.payable_balance > 0 ? '#D97706' : '#10B981' }}>
                          ₹{Number(part.payable_balance || 0).toLocaleString()}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: part.payable_balance > 0 ? '#B45309' : '#10B981', fontWeight: 700 }}>
                          {part.payable_balance > 0 ? 'Due to Payout' : 'Settled'}
                        </div>
                      </td>

                      {/* Disburse Button */}
                      <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                        <button
                          onClick={() => handleOpenDisburseForPartner(part)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 6,
                            border: 'none',
                            background: '#0B3C95',
                            color: '#FFFFFF',
                            fontSize: '0.76rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            boxShadow: '0 2px 4px rgba(11, 60, 149, 0.2)'
                          }}
                        >
                          <Send size={12} />
                          <span>Disburse</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: SERVICE COMMISSION PERCENTAGE RULES */}
      {/* ========================================================================= */}
      {activeTab === 'rules' && (
        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC' }}>
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0F172A' }}>
              Service Revenue Commission Sharing Percentage Rules
            </h3>
            <p style={{ margin: '3px 0 0 0', fontSize: '0.78rem', color: '#64748B' }}>
              Define the percentage share given to Dealers and Vendors on car washes, detailing, mechanical repairs, and sticker orders made by their tagged vehicles.
            </p>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569', fontWeight: 800, textTransform: 'uppercase', fontSize: '0.74rem', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '14px 18px' }}>Rule Name & Description</th>
                  <th style={{ padding: '14px 18px' }}>Target Channel</th>
                  <th style={{ padding: '14px 18px' }}>Applies To Service</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center' }}>Commission Percentage</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center' }}>Active Status</th>
                  <th style={{ padding: '14px 18px', textAlign: 'center' }}>Edit Rule</th>
                </tr>
              </thead>
              <tbody>
                {rules.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>
                      No rules configured. Click "Add Service Percentage Rule" above to create one.
                    </td>
                  </tr>
                ) : (
                  rules.map(rule => (
                    <tr key={rule.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      {/* Name & Desc */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.88rem' }}>
                          {rule.name}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 2 }}>
                          {rule.description || 'Auto-applied on all customer service completions'}
                        </div>
                      </td>

                      {/* Target Channel */}
                      <td style={{ padding: '14px 18px' }}>
                        <span style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'capitalize', color: rule.target_type === 'dealer' ? '#1D4ED8' : rule.target_type === 'vendor' ? '#7C3AED' : '#0F172A', background: '#F1F5F9', padding: '3px 8px', borderRadius: 4 }}>
                          {rule.target_type === 'all' ? 'All (Dealers & Vendors)' : rule.target_type}
                        </span>
                      </td>

                      {/* Service Type */}
                      <td style={{ padding: '14px 18px' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
                          {rule.applies_to_service.replace(/_/g, ' ').toUpperCase()}
                        </span>
                      </td>

                      {/* Percentage */}
                      <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                        <span style={{ fontSize: '1.05rem', fontWeight: 900, color: '#0B3C95', background: '#EEF2FF', padding: '4px 12px', borderRadius: 8, border: '1px solid #C7D2FE' }}>
                          {rule.commission_percent}%
                        </span>
                      </td>

                      {/* Status */}
                      <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                        {rule.is_active ? (
                          <span style={{ background: '#ECFDF5', color: '#047857', padding: '3px 8px', borderRadius: 4, fontSize: '0.72rem', fontWeight: 800 }}>
                            Active
                          </span>
                        ) : (
                          <span style={{ background: '#F1F5F9', color: '#64748B', padding: '3px 8px', borderRadius: 4, fontSize: '0.72rem', fontWeight: 800 }}>
                            Disabled
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td style={{ padding: '14px 18px', textAlign: 'center' }}>
                        <button
                          onClick={() => handleOpenEditRule(rule)}
                          style={{
                            padding: '5px 12px',
                            borderRadius: 6,
                            border: '1px solid #CBD5E1',
                            background: '#FFFFFF',
                            color: '#334155',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Modify %
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: INITIATE PAYOUT TRANSFER OR CUSTOMER REFUND */}
      {/* ========================================================================= */}
      {isPayoutModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: 14,
            width: '100%',
            maxWidth: 580,
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            overflow: 'hidden',
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column'
          }}>
            {/* Header */}
            <div style={{
              padding: '16px 22px',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#F8FAFC'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 8, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #E0E7FF' }}>
                  <Send size={18} color="#0B3C95" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>
                    {payoutFormData.payout_type === 'customer_refund' ? 'Process Customer Refund' : 'Disburse Commission Money Transfer'}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748B' }}>
                    Super Admin authorization gate with corporate audit ledger stamp
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPayoutModalOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmitPayout} style={{ overflowY: 'auto', padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Transaction Type */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: 4 }}>
                  Transaction Category *
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setPayoutFormData({ ...payoutFormData, payout_type: 'dealer_commission', beneficiary_type: 'dealer' })}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: payoutFormData.payout_type === 'dealer_commission' ? '2px solid #0B3C95' : '1px solid #CBD5E1',
                      background: payoutFormData.payout_type === 'dealer_commission' ? '#EFF6FF' : '#FFFFFF',
                      color: payoutFormData.payout_type === 'dealer_commission' ? '#0B3C95' : '#475569',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    🏢 Dealer Commission
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayoutFormData({ ...payoutFormData, payout_type: 'vendor_commission', beneficiary_type: 'vendor' })}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: payoutFormData.payout_type === 'vendor_commission' ? '2px solid #7C3AED' : '1px solid #CBD5E1',
                      background: payoutFormData.payout_type === 'vendor_commission' ? '#F5F3FF' : '#FFFFFF',
                      color: payoutFormData.payout_type === 'vendor_commission' ? '#7C3AED' : '#475569',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    🏪 Vendor Commission
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayoutFormData({ ...payoutFormData, payout_type: 'customer_refund', beneficiary_type: 'customer' })}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: payoutFormData.payout_type === 'customer_refund' ? '2px solid #E11D48' : '1px solid #CBD5E1',
                      background: payoutFormData.payout_type === 'customer_refund' ? '#FFF1F2' : '#FFFFFF',
                      color: payoutFormData.payout_type === 'customer_refund' ? '#E11D48' : '#475569',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    ↩️ Customer Refund
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayoutFormData({ ...payoutFormData, payout_type: 'partner_transfer', beneficiary_type: 'partner' })}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: payoutFormData.payout_type === 'partner_transfer' ? '2px solid #047857' : '1px solid #CBD5E1',
                      background: payoutFormData.payout_type === 'partner_transfer' ? '#ECFDF5' : '#FFFFFF',
                      color: payoutFormData.payout_type === 'partner_transfer' ? '#047857' : '#475569',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    ↗️ Direct Partner Transfer
                  </button>
                </div>
              </div>

              {/* Quick Select Beneficiary */}
              {partners.length > 0 && payoutFormData.payout_type !== 'customer_refund' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Quick Select Existing Dealer / Vendor
                  </label>
                  <select
                    onChange={handleBeneficiarySelect}
                    value={payoutFormData.beneficiary_id}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                  >
                    <option value="">-- Choose Partner or Fill Manually Below --</option>
                    {partners.map(p => (
                      <option key={p.partner_id} value={p.partner_id}>
                        {p.partner_name} ({p.partner_type.toUpperCase()}) — Pending: ₹{Number(p.payable_balance || 0).toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Beneficiary Name & Phone */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Beneficiary Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Auto Care / Rajesh Sharma"
                    value={payoutFormData.beneficiary_name}
                    onChange={(e) => setPayoutFormData({ ...payoutFormData, beneficiary_name: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Contact Phone Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 9876543210"
                    value={payoutFormData.beneficiary_phone}
                    onChange={(e) => setPayoutFormData({ ...payoutFormData, beneficiary_phone: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              {/* Beneficiary Account / UPI */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Beneficiary Bank Account / UPI ID
                </label>
                <input
                  type="text"
                  placeholder="e.g. HDFC0001234 A/C 502000... or dealer@okhdfcbank"
                  value={payoutFormData.beneficiary_account}
                  onChange={(e) => setPayoutFormData({ ...payoutFormData, beneficiary_account: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                />
              </div>

              {/* Amount & Commission Share */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: 4 }}>
                    Disbursement Amount (₹) *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <IndianRupee size={16} color="#64748B" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0.00"
                      value={payoutFormData.amount}
                      onChange={(e) => setPayoutFormData({ ...payoutFormData, amount: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '8px 12px 8px 32px',
                        borderRadius: 8,
                        border: '1.5px solid #0B3C95',
                        fontSize: '1rem',
                        fontWeight: 900,
                        color: '#0B3C95'
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Commission %
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="15.00"
                    value={payoutFormData.commission_percent}
                    onChange={(e) => setPayoutFormData({ ...payoutFormData, commission_percent: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              {/* Transfer Mode & UTR */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Transfer Mode
                  </label>
                  <select
                    value={payoutFormData.transfer_mode}
                    onChange={(e) => setPayoutFormData({ ...payoutFormData, transfer_mode: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                  >
                    <option value="Bank Transfer (NEFT/IMPS)">Bank Transfer (NEFT/IMPS)</option>
                    <option value="UPI Instant (VPA)">UPI Instant (VPA)</option>
                    <option value="Razorpay Payouts (Direct Linked)">Razorpay Payouts (Direct Linked)</option>
                    <option value="Cheque / DD">Cheque / Demand Draft</option>
                    <option value="Cash Handover">Cash Handover</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Bank Transaction Ref / UTR
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. UTR-2026103009"
                    value={payoutFormData.transaction_utr}
                    onChange={(e) => setPayoutFormData({ ...payoutFormData, transaction_utr: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem', fontFamily: 'monospace' }}
                  />
                </div>
              </div>

              {/* Service Reference & Notes */}
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Service / Tag Booking Reference
                </label>
                <input
                  type="text"
                  placeholder="e.g. Tagged customer wash / periodic service / Booking #BK-9912"
                  value={payoutFormData.service_reference}
                  onChange={(e) => setPayoutFormData({ ...payoutFormData, service_reference: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Disbursement Notes & Audit Remarks
                </label>
                <textarea
                  rows={2}
                  placeholder="Additional remarks or customer ticket references for audit trail..."
                  value={payoutFormData.notes}
                  onChange={(e) => setPayoutFormData({ ...payoutFormData, notes: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem', resize: 'none' }}
                />
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10, borderTop: '1px solid #E2E8F0', paddingTop: 14 }}>
                <button
                  type="button"
                  onClick={() => setIsPayoutModalOpen(false)}
                  style={{ padding: '8px 16px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '8px 20px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#0B3C95',
                    color: '#FFFFFF',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                >
                  <CheckCircle2 size={15} />
                  <span>{submitting ? 'Recording...' : 'Authorize & Disburse'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: VIEW CORPORATE DISBURSEMENT VOUCHER / SLIP */}
      {/* ========================================================================= */}
      {isVoucherModalOpen && selectedVoucher && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.7)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999999,
          padding: 16
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: 14,
            width: '100%',
            maxWidth: 540,
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)',
            overflow: 'hidden'
          }}>
            {/* Slip Header */}
            <div style={{ background: '#0B3C95', color: '#FFFFFF', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '1.15rem', fontWeight: 900, letterSpacing: '0.04em' }}>CARFRND SMART FLEET</div>
                <div style={{ fontSize: '0.74rem', opacity: 0.9 }}>Partner Payout & Transfer Advice Voucher</div>
              </div>
              <button
                onClick={() => setIsVoucherModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#FFFFFF', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Slip Content */}
            <div style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #CBD5E1', paddingBottom: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 800 }}>Voucher Code</div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 900, color: '#0F172A', fontFamily: 'monospace' }}>{selectedVoucher.payout_code}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748B', textTransform: 'uppercase', fontWeight: 800 }}>Disbursement Date</div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0F172A' }}>
                    {new Date(selectedVoucher.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </div>
                </div>
              </div>

              {/* Amount Highlight */}
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10, padding: '16px', textAlign: 'center', marginBottom: 18 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>Amount Disbursed</div>
                <div style={{ fontSize: '2.1rem', fontWeight: 900, color: '#0B3C95', margin: '4px 0' }}>
                  ₹{Number(selectedVoucher.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 800 }}>
                  STATUS: {selectedVoucher.status.toUpperCase()}
                </div>
              </div>

              {/* Details Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: '0.82rem', marginBottom: 16 }}>
                <div>
                  <span style={{ color: '#64748B', display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>BENEFICIARY</span>
                  <strong style={{ color: '#0F172A' }}>{selectedVoucher.beneficiary_name}</strong>
                  <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{selectedVoucher.beneficiary_phone || 'N/A'}</div>
                </div>
                <div>
                  <span style={{ color: '#64748B', display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>TRANSFER MODE</span>
                  <strong style={{ color: '#0F172A' }}>{selectedVoucher.transfer_mode}</strong>
                  <div style={{ fontSize: '0.72rem', color: '#64748B', fontFamily: 'monospace' }}>{selectedVoucher.beneficiary_account || 'N/A'}</div>
                </div>
                <div>
                  <span style={{ color: '#64748B', display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>BANK UTR REF</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0B3C95' }}>{selectedVoucher.transaction_utr || 'Auto-cleared'}</span>
                </div>
                <div>
                  <span style={{ color: '#64748B', display: 'block', fontSize: '0.72rem', fontWeight: 700 }}>COMMISSION SHARE</span>
                  <strong>{selectedVoucher.commission_percent ? `${selectedVoucher.commission_percent}%` : 'Standard'}</strong>
                </div>
              </div>

              {selectedVoucher.service_reference && (
                <div style={{ background: '#EFF6FF', borderRadius: 6, padding: '8px 12px', fontSize: '0.76rem', color: '#1E40AF', marginBottom: 16 }}>
                  <strong>Service Reference:</strong> {selectedVoucher.service_reference}
                </div>
              )}

              {/* Audit stamp */}
              <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>
                  Audited & Approved by <strong>{selectedVoucher.disbursed_by || 'Super Admin'}</strong>
                </div>
                <button
                  onClick={() => window.print()}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 6,
                    border: '1px solid #CBD5E1',
                    background: '#FFFFFF',
                    color: '#334155',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <Printer size={13} />
                  <span>Print Slip</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: ADD / EDIT COMMISSION PERCENTAGE RULE */}
      {/* ========================================================================= */}
      {isRuleModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: 16
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: 14,
            width: '100%',
            maxWidth: 480,
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            overflow: 'hidden'
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Percent size={18} color="#0B3C95" />
                <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0F172A' }}>
                  {editingRule ? 'Modify Commission Percentage Rule' : 'Add Service Commission Percentage Rule'}
                </h3>
              </div>
              <button
                onClick={() => setIsRuleModalOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitRule} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Rule Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Standard Dealer Customer Service Share"
                  value={ruleFormData.name}
                  onChange={(e) => setRuleFormData({ ...ruleFormData, name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Target Channel
                  </label>
                  <select
                    value={ruleFormData.target_type}
                    onChange={(e) => setRuleFormData({ ...ruleFormData, target_type: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                  >
                    <option value="all">All Outlets</option>
                    <option value="dealer">Authorized Dealers</option>
                    <option value="vendor">Service Vendors</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#334155', marginBottom: 4 }}>
                    Commission % *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    placeholder="15.00"
                    value={ruleFormData.commission_percent}
                    onChange={(e) => setRuleFormData({ ...ruleFormData, commission_percent: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #0B3C95', fontSize: '0.9rem', fontWeight: 800, color: '#0B3C95' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Applies to Service Type
                </label>
                <select
                  value={ruleFormData.applies_to_service}
                  onChange={(e) => setRuleFormData({ ...ruleFormData, applies_to_service: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                >
                  <option value="all_services">All Services & Bookings</option>
                  <option value="car_wash">Car Wash & Doorstep Foam</option>
                  <option value="detailing">Detailing, PPF & Coating</option>
                  <option value="periodic_service">Periodic Maintenance & Oil</option>
                  <option value="sticker_sales">QR Sticker Sales</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Rule Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Explain when this commission applies..."
                  value={ruleFormData.description}
                  onChange={(e) => setRuleFormData({ ...ruleFormData, description: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.84rem', resize: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setIsRuleModalOpen(false)}
                  style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #CBD5E1', background: '#FFFFFF', color: '#475569', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#0B3C95', color: '#FFFFFF', fontSize: '0.82rem', fontWeight: 800, cursor: 'pointer' }}
                >
                  {submitting ? 'Saving...' : 'Save Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

