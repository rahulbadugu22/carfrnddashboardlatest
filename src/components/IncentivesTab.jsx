import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  IndianRupee, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ShieldCheck, 
  DollarSign, 
  ArrowRight, 
  Filter, 
  Search, 
  RefreshCw, 
  UserCheck, 
  RotateCcw, 
  Check, 
  X, 
  Lock, 
  FileText,
  BadgeAlert,
  Wallet,
  Building2,
  Calendar,
  Layers,
  Sparkles
} from 'lucide-react';
import { API_ENDPOINTS } from '../config/api';

export default function IncentivesTab() {
  const [incentives, setIncentives] = useState([]);
  const [cashCollections, setCashCollections] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Sub-tab: 'incentives' | 'cash'
  const [subTab, setSubTab] = useState('incentives');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [monthFilter, setMonthFilter] = useState('ALL'); // 'ALL' | 'THIS_MONTH' | 'LAST_MONTH'

  // Modals
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [isReverseModalOpen, setIsReverseModalOpen] = useState(false);
  const [isAddCashModalOpen, setIsAddCashModalOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  // Form states
  const [payoutData, setPayoutData] = useState({
    payoutReference: '',
    payoutDate: new Date().toISOString().split('T')[0]
  });

  const [reverseData, setReverseData] = useState({
    reason: 'Customer/Vendor Cancelled & Refunded',
    reversalReference: ''
  });

  const [cashFormData, setCashFormData] = useState({
    amount: '',
    collected_by: '',
    customer_vendor_name: '',
    purpose: 'vendor_onboarding_fee',
    notes: ''
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [incRes, cashRes, staffRes] = await Promise.all([
        fetch(API_ENDPOINTS.incentives),
        fetch(API_ENDPOINTS.cashCollections),
        fetch(API_ENDPOINTS.staff)
      ]);

      if (incRes.ok) {
        const iData = await incRes.json();
        setIncentives(iData.incentives || []);
      }
      if (cashRes.ok) {
        const cData = await cashRes.json();
        setCashCollections(cData.collections || []);
      }
      if (staffRes.ok) {
        const sData = await staffRes.json();
        setStaffList(sData.staff || []);
      }
    } catch (err) {
      console.error('Error fetching incentive ledger:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Filtered Incentives
  const filteredIncentives = useMemo(() => {
    return incentives.filter(i => {
      const matchesType = typeFilter === 'ALL' || i.incentive_type === typeFilter;
      const matchesStatus = statusFilter === 'ALL' || i.status === statusFilter;
      let matchesMonth = true;
      if (monthFilter !== 'ALL' && i.created_at) {
        const d = new Date(i.created_at);
        const yr = d.getFullYear();
        const mo = d.getMonth();
        if (monthFilter === 'THIS_MONTH') {
          matchesMonth = yr === 2026 && mo === 8;
        } else if (monthFilter === 'LAST_MONTH') {
          matchesMonth = yr === 2026 && mo === 7;
        }
      }
      return matchesType && matchesStatus && matchesMonth;
    });
  }, [incentives, typeFilter, statusFilter, monthFilter]);

  // Financial Rollups
  const stats = useMemo(() => {
    const totalAccrued = incentives
      .filter(i => i.status !== 'reversed' && i.status !== 'cancelled')
      .reduce((sum, i) => sum + parseFloat(i.incentive_amount || 0), 0);

    const pendingApproval = incentives
      .filter(i => i.status === 'pending')
      .reduce((sum, i) => sum + parseFloat(i.incentive_amount || 0), 0);

    const releasedPayouts = incentives
      .filter(i => i.status === 'payout_released')
      .reduce((sum, i) => sum + parseFloat(i.incentive_amount || 0), 0);

    const pendingCash = cashCollections
      .filter(c => c.verification_status === 'Pending')
      .reduce((sum, c) => sum + parseFloat(c.amount || 0), 0);

    return { totalAccrued, pendingApproval, releasedPayouts, pendingCash };
  }, [incentives, cashCollections]);

  // Handle Approve
  const handleApprove = async (txId) => {
    try {
      const res = await fetch(API_ENDPOINTS.approveIncentive(txId), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvedBy: 'Super Admin' })
      });
      if (res.ok) {
        showToast('Incentive approved! Ready for payout release.');
        fetchData();
      }
    } catch (err) {
      console.error('Approval error:', err);
    }
  };

  // Open Payout Modal
  const handleOpenPayout = (tx) => {
    setSelectedTx(tx);
    setPayoutData({
      payoutReference: `PAY-UPI-${Date.now().toString().slice(-6)}`,
      payoutDate: new Date().toISOString().split('T')[0]
    });
    setIsPayoutModalOpen(true);
  };

  // Submit Payout Release
  const handleReleasePayout = async (e) => {
    e.preventDefault();
    if (!selectedTx) return;

    try {
      const res = await fetch(API_ENDPOINTS.releasePayout(selectedTx.id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payoutData)
      });
      if (res.ok) {
        showToast(`Payout Released: ₹${selectedTx.incentive_amount} to ${selectedTx.staff_name}`);
        setIsPayoutModalOpen(false);
        fetchData();
      }
    } catch (err) {
      console.error('Payout release error:', err);
    }
  };

  // Open Reversal Modal
  const handleOpenReverse = (tx) => {
    setSelectedTx(tx);
    setReverseData({
      reason: 'Transaction cancelled / refunded by partner',
      reversalReference: `REV-${Date.now().toString().slice(-6)}`
    });
    setIsReverseModalOpen(true);
  };

  // Submit Reversal
  const handleReverseSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTx) return;

    try {
      const res = await fetch(API_ENDPOINTS.reverseIncentive(selectedTx.id), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reverseData)
      });
      if (res.ok) {
        showToast('Incentive reversed and clawback deduction recorded.');
        setIsReverseModalOpen(false);
        fetchData();
      }
    } catch (err) {
      console.error('Reversal error:', err);
    }
  };

  // Cash Verification Handler
  const handleVerifyCash = async (id, status) => {
    try {
      const res = await fetch(API_ENDPOINTS.verifyCash(id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verification_status: status, verified_by: 'Super Admin' })
      });
      if (res.ok) {
        showToast(`Cash collection status marked: ${status}`);
        fetchData();
      }
    } catch (err) {
      console.error('Cash verification error:', err);
    }
  };

  // Submit Cash Collection
  const handleSaveCash = async (e) => {
    e.preventDefault();
    if (!cashFormData.amount || !cashFormData.collected_by) {
      alert('Amount and Collector are required.');
      return;
    }

    try {
      const res = await fetch(API_ENDPOINTS.cashCollections, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cashFormData)
      });
      if (res.ok) {
        showToast('Cash collection record submitted for admin verification.');
        setIsAddCashModalOpen(false);
        fetchData();
      }
    } catch (err) {
      console.error('Save cash error:', err);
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
          <h1 className="page-title">Incentive Engine & Cash Verification Ledger</h1>
          <p className="page-subtitle">
            Auditable 4-stage payouts for Zone Reps (₹500 vendor onboarding) and State Reps (sticker sales). Strictly separated from car wash & repair service revenue.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn-secondary" onClick={fetchData} disabled={loading}>
            <RefreshCw size={15} className={loading ? 'spin-animation' : ''} />
            <span>Refresh</span>
          </button>
          <button className="btn-primary" onClick={() => setIsAddCashModalOpen(true)}>
            <IndianRupee size={16} />
            <span>Record Cash Collection</span>
          </button>
        </div>
      </div>

      {/* Non-Negotiable Rules Banner */}
      <div style={{
        background: '#EFF6FF',
        border: '1px solid #BFDBFE',
        borderRadius: 10,
        padding: '12px 18px',
        marginBottom: 20,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShieldCheck size={20} color="#0B3C95" />
          <div style={{ fontSize: '0.82rem', color: '#1E3A8A' }}>
            <strong>Strict Compliance Active:</strong> Zone Reps receive fixed <strong>₹500</strong> per verified vendor onboarding. State Reps earn only on verified sticker payments. <strong>₹0 commission</strong> on car wash, detailing, tyre, or repair transactions.
          </div>
        </div>
        <span style={{ fontSize: '0.72rem', fontWeight: 800, background: '#DBEAFE', color: '#1E40AF', padding: '3px 8px', borderRadius: 4 }}>
          Zero Service Commission Enforced
        </span>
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
                Total Accrued
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#0F172A', marginTop: 4 }}>
                ₹{stats.totalAccrued.toLocaleString()}
              </div>
            </div>
            <div className="stat-icon-wrap blue" style={{ width: 40, height: 40, borderRadius: 10, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IndianRupee size={22} color="#0B3C95" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 700, marginTop: 10 }}>
            Earned by field staff
          </div>
        </div>

        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                Pending Approvals
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#F59E0B', marginTop: 4 }}>
                ₹{stats.pendingApproval.toLocaleString()}
              </div>
            </div>
            <div className="stat-icon-wrap amber" style={{ width: 40, height: 40, borderRadius: 10, background: '#FFFBEB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={22} color="#F59E0B" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 10 }}>
            Awaiting Super Admin sign-off
          </div>
        </div>

        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                Released Payouts
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#059669', marginTop: 4 }}>
                ₹{stats.releasedPayouts.toLocaleString()}
              </div>
            </div>
            <div className="stat-icon-wrap green" style={{ width: 40, height: 40, borderRadius: 10, background: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={22} color="#10B981" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#10B981', fontWeight: 700, marginTop: 10 }}>
            Direct UPI / Bank credited
          </div>
        </div>

        <div className="stat-card" style={{ padding: '20px 22px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
            <div>
              <span className="stat-title" style={{ fontSize: '0.8rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>
                Cash Under Verification
              </span>
              <div className="stat-value" style={{ fontSize: '1.9rem', fontWeight: 900, color: '#FF2B85', marginTop: 4 }}>
                ₹{stats.pendingCash.toLocaleString()}
              </div>
            </div>
            <div className="stat-icon-wrap magenta" style={{ width: 40, height: 40, borderRadius: 10, background: '#FDF2F8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={22} color="#FF2B85" />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 10 }}>
            Field cash submitted
          </div>
        </div>
      </div>

      {/* Sub Tabs Toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setSubTab('incentives')}
            style={{
              padding: '10px 18px',
              fontSize: '0.9rem',
              fontWeight: 800,
              background: 'transparent',
              border: 'none',
              borderBottom: subTab === 'incentives' ? '3px solid #0B3C95' : '3px solid transparent',
              color: subTab === 'incentives' ? '#0B3C95' : '#64748B',
              cursor: 'pointer'
            }}
          >
            Staff Incentive Ledger ({incentives.length})
          </button>
          <button
            onClick={() => setSubTab('cash')}
            style={{
              padding: '10px 18px',
              fontSize: '0.9rem',
              fontWeight: 800,
              background: 'transparent',
              border: 'none',
              borderBottom: subTab === 'cash' ? '3px solid #0B3C95' : '3px solid transparent',
              color: subTab === 'cash' ? '#0B3C95' : '#64748B',
              cursor: 'pointer'
            }}
          >
            Cash Collections Verification ({cashCollections.length})
          </button>
        </div>

        {subTab === 'incentives' && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.8rem', background: '#FFF', fontWeight: 700, color: monthFilter !== 'ALL' ? '#0B3C95' : '#334155', cursor: 'pointer' }}
            >
              <option value="ALL">All Months</option>
              <option value="THIS_MONTH">This Month (Sep 2026)</option>
              <option value="LAST_MONTH">Last Month (Aug 2026)</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.8rem', background: '#FFF' }}
            >
              <option value="ALL">All Incentive Types</option>
              <option value="vendor_onboarding">Zone Rep (₹500 Vendor Onboarding)</option>
              <option value="sticker_sale">State Rep (Sticker Sales)</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.8rem', background: '#FFF' }}
            >
              <option value="ALL">All Statuses</option>
              <option value="pending">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="payout_released">Payout Released</option>
              <option value="reversed">Reversed / Clawback</option>
            </select>
          </div>
        )}
      </div>

      {/* VIEW 1: INCENTIVES LEDGER */}
      {subTab === 'incentives' && (
        <div className="dashboard-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Transaction ID</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Staff Beneficiary</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Incentive Type</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Originating Source</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Payable Amount</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Service Comm.</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Status</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredIncentives.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
                      No incentives found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredIncentives.map(tx => (
                    <tr key={tx.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontFamily: 'monospace', fontWeight: 800, color: '#0B3C95', fontSize: '0.82rem' }}>
                          {tx.transaction_id}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                          {new Date(tx.created_at).toLocaleDateString('en-IN')}
                        </div>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0F172A' }}>
                          {tx.staff_name}
                        </div>
                        <span style={{ fontSize: '0.74rem', color: '#64748B' }}>{tx.staff_role}</span>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <span style={{
                          display: 'inline-flex',
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          background: tx.incentive_type === 'vendor_onboarding' ? '#ECFDF5' : '#EEF2FF',
                          color: tx.incentive_type === 'vendor_onboarding' ? '#065F46' : '#0B3C95'
                        }}>
                          {tx.incentive_type === 'vendor_onboarding' ? 'Vendor Onboarding (₹500)' : 'Sticker Order Sales'}
                        </span>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A' }}>
                          {tx.source_business_name}
                        </div>
                        <span style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Ref: {tx.source_reference_id}</span>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <span style={{ fontSize: '0.92rem', fontWeight: 900, color: parseFloat(tx.incentive_amount) >= 0 ? '#059669' : '#EF4444' }}>
                          ₹{parseFloat(tx.incentive_amount).toFixed(2)}
                        </span>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#64748B', background: '#F1F5F9', padding: '2px 6px', borderRadius: 4 }}>
                          ₹0.00 (N/A)
                        </span>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <span style={{
                          display: 'inline-flex',
                          padding: '3px 8px',
                          borderRadius: 6,
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          background: tx.status === 'payout_released' ? '#ECFDF5' : tx.status === 'approved' ? '#EFF6FF' : tx.status === 'reversed' ? '#FEF2F2' : '#FFFBEB',
                          color: tx.status === 'payout_released' ? '#065F46' : tx.status === 'approved' ? '#1E40AF' : tx.status === 'reversed' ? '#991B1B' : '#92400E'
                        }}>
                          {tx.status.toUpperCase()}
                        </span>
                      </td>

                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          {tx.status === 'pending' && (
                            <button
                              className="btn-primary"
                              style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                              onClick={() => handleApprove(tx.id)}
                            >
                              <Check size={12} />
                              <span>Approve</span>
                            </button>
                          )}

                          {tx.status === 'approved' && (
                            <button
                              className="btn-primary"
                              style={{ padding: '4px 10px', fontSize: '0.75rem', background: '#059669', borderColor: '#059669' }}
                              onClick={() => handleOpenPayout(tx)}
                            >
                              <Wallet size={12} />
                              <span>Release Payout</span>
                            </button>
                          )}

                          {tx.status !== 'reversed' && (
                            <button
                              className="btn-icon-action"
                              title="Clawback / Reverse Incentive on Refund"
                              onClick={() => handleOpenReverse(tx)}
                            >
                              <RotateCcw size={14} color="#EF4444" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: CASH COLLECTIONS LEDGER */}
      {subTab === 'cash' && (
        <div className="dashboard-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Receipt No</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Collected By</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Vendor / Customer</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Purpose</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Amount</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>Verification</th>
                  <th style={{ padding: '14px 18px', fontSize: '0.78rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {cashCollections.map(c => (
                  <tr key={c.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '14px 18px' }}>
                      <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#0B3C95' }}>{c.receipt_no}</span>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{new Date(c.collection_date).toLocaleDateString('en-IN')}</div>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontSize: '0.86rem', fontWeight: 800 }}>{c.collected_by_name}</div>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>{c.customer_vendor_name}</div>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <span style={{ fontSize: '0.76rem', color: '#475569', background: '#F1F5F9', padding: '2px 8px', borderRadius: 4 }}>
                        {c.purpose.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <span style={{ fontSize: '0.92rem', fontWeight: 900, color: '#0F172A' }}>₹{parseFloat(c.amount).toFixed(2)}</span>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <span style={{
                        display: 'inline-flex',
                        padding: '3px 8px',
                        borderRadius: 6,
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        background: c.verification_status === 'Verified' ? '#ECFDF5' : c.verification_status === 'Rejected' ? '#FEF2F2' : '#FFFBEB',
                        color: c.verification_status === 'Verified' ? '#065F46' : c.verification_status === 'Rejected' ? '#991B1B' : '#92400E'
                      }}>
                        {c.verification_status}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      {c.verification_status === 'Pending' && (
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            className="btn-primary"
                            style={{ padding: '4px 8px', fontSize: '0.75rem', background: '#059669', borderColor: '#059669' }}
                            onClick={() => handleVerifyCash(c.id, 'Verified')}
                          >
                            Verify
                          </button>
                          <button
                            className="btn-secondary"
                            style={{ padding: '4px 8px', fontSize: '0.75rem', color: '#EF4444' }}
                            onClick={() => handleVerifyCash(c.id, 'Rejected')}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: RELEASE PAYOUT */}
      {/* ======================================================== */}
      {isPayoutModalOpen && selectedTx && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 460, padding: '24px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', marginBottom: 10 }}>
              Release Incentive Payout
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#64748B', marginBottom: 14 }}>
              Disburse ₹{selectedTx.incentive_amount} to <strong>{selectedTx.staff_name}</strong>.
            </p>

            <form onSubmit={handleReleasePayout} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Payout / Bank / UPI Reference ID</label>
                <input
                  type="text"
                  required
                  value={payoutData.payoutReference}
                  onChange={(e) => setPayoutData({ ...payoutData, payoutReference: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Payout Release Date</label>
                <input
                  type="date"
                  required
                  value={payoutData.payoutDate}
                  onChange={(e) => setPayoutData({ ...payoutData, payoutDate: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setIsPayoutModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary" style={{ background: '#059669', borderColor: '#059669' }}>
                  Confirm & Release Payout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: REVERSAL / CLAWBACK */}
      {/* ======================================================== */}
      {isReverseModalOpen && selectedTx && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 460, padding: '24px' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#991B1B', marginBottom: 10 }}>
              Incentive Reversal / Clawback
            </h3>
            <p style={{ fontSize: '0.8rem', color: '#64748B', marginBottom: 14 }}>
              Creates an offsetting debit entry in the ledger to deduct ₹{selectedTx.incentive_amount} from future payouts. Historical records will remain intact for financial audit.
            </p>

            <form onSubmit={handleReverseSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Reversal Reason</label>
                <input
                  type="text"
                  required
                  value={reverseData.reason}
                  onChange={(e) => setReverseData({ ...reverseData, reason: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setIsReverseModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary" style={{ background: '#EF4444', borderColor: '#EF4444' }}>
                  Confirm Reversal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 3: RECORD CASH */}
      {/* ======================================================== */}
      {isAddCashModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(15, 23, 42, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#FFFFFF', borderRadius: 14, width: '100%', maxWidth: 480, padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>Record Field Cash Collection</h3>
              <button className="btn-icon-action" onClick={() => setIsAddCashModalOpen(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleSaveCash} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="2500"
                  value={cashFormData.amount}
                  onChange={(e) => setCashFormData({ ...cashFormData, amount: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Collected By (Staff Member) *</label>
                <select
                  required
                  value={cashFormData.collected_by}
                  onChange={(e) => setCashFormData({ ...cashFormData, collected_by: e.target.value })}
                  style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                >
                  <option value="">-- Select Collector --</option>
                  {staffList.map(s => <option key={s.id} value={s.id}>{s.name} ({s.zone})</option>)}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Customer / Vendor Business Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Auto Detailing"
                  value={cashFormData.customer_vendor_name}
                  onChange={(e) => setCashFormData({ ...cashFormData, customer_vendor_name: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>Purpose</label>
                <select
                  value={cashFormData.purpose}
                  onChange={(e) => setCashFormData({ ...cashFormData, purpose: e.target.value })}
                  style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                >
                  <option value="vendor_onboarding_fee">Vendor Onboarding Fee</option>
                  <option value="sticker_order_cash">Sticker Order Physical Cash</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button type="button" className="btn-secondary" onClick={() => setIsAddCashModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Submit for Verification</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
