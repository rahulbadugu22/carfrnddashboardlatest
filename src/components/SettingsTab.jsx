import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  ShieldAlert, 
  Plus, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  AlertTriangle, 
  Car, 
  Bell, 
  Sparkles, 
  Truck, 
  ShieldCheck, 
  Sliders, 
  Smartphone, 
  PhoneCall, 
  Lock, 
  Save, 
  RotateCcw,
  X,
  Check,
  ToggleLeft,
  ToggleRight,
  Info,
  QrCode,
  IndianRupee,
  Percent,
  HelpCircle,
  RefreshCw,
  Globe,
  FileText,
  CreditCard,
  Eye,
  EyeOff,
  Key
} from 'lucide-react';
import { API_ENDPOINTS } from '../config/api';
import WebsiteOrdersControlCard from './WebsiteOrdersControlCard';

const DEFAULT_REASONS = [
  {
    id: 'pr-1',
    code: 'BLOCKING_GATE',
    title: 'Vehicle Blocking Driveway / Gate',
    description: 'Car is parked in front of a private garage, residential gate, or blocking entrance/exit.',
    category: 'Obstruction',
    icon: 'Car',
    severity: 'High',
    is_active: true,
    sort_order: 1
  },
  {
    id: 'pr-2',
    code: 'NO_PARKING_ZONE',
    title: 'Parked in No-Parking / Tow Zone',
    description: 'Vehicle parked in a restricted commercial bay, emergency lane, or municipal tow-away spot.',
    category: 'Violation',
    icon: 'ShieldAlert',
    severity: 'High',
    is_active: true,
    sort_order: 2
  },
  {
    id: 'pr-3',
    code: 'WINDOW_OPEN',
    title: 'Windows / Sunroof Left Open',
    description: 'Car windows or panoramic sunroof left rolled down in public space with weather/theft risk.',
    category: 'Security',
    icon: 'ShieldAlert',
    severity: 'Medium',
    is_active: true,
    sort_order: 3
  },
  {
    id: 'pr-4',
    code: 'LIGHTS_ON',
    title: 'Headlights / Hazard Lights Left ON',
    description: 'Parking lights, headlights, or hazard flashers left active with battery draining risk.',
    category: 'Maintenance',
    icon: 'Sparkles',
    severity: 'Medium',
    is_active: true,
    sort_order: 4
  },
  {
    id: 'pr-5',
    code: 'ALARM_TRIGGERED',
    title: 'Car Security Alarm / Horn Triggered',
    description: 'Security siren or vehicle horn is sounding continuously and disturbing the neighborhood.',
    category: 'Security',
    icon: 'Bell',
    severity: 'Urgent',
    is_active: true,
    sort_order: 5
  },
  {
    id: 'pr-6',
    code: 'ACCIDENT_SCRATCH',
    title: 'Minor Scratch / Bump / Incident Alert',
    description: 'Vehicle was brushed or tapped while parked outside or during tight parking maneuvers.',
    category: 'Incident',
    icon: 'AlertTriangle',
    severity: 'Medium',
    is_active: true,
    sort_order: 6
  },
  {
    id: 'pr-7',
    code: 'EMERGENCY_MOVE',
    title: 'Emergency Move Required (Utility / Ambulance)',
    description: 'Immediate relocation required for road repair, utility digging, or emergency access.',
    category: 'Urgent Need',
    icon: 'Truck',
    severity: 'Urgent',
    sort_order: 7
  }
];

export default function SettingsTab() {
  const [activeTab, setActiveTab] = useState('parking-reasons');
  const [reasons, setReasons] = useState(DEFAULT_REASONS);
  const [loading, setLoading] = useState(true);
  const [savingNotice, setSavingNotice] = useState(null);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReason, setEditingReason] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Obstruction',
    severity: 'Medium',
    icon: 'Car',
    isActive: true,
    sortOrder: 1
  });

  // Twilio / Privacy Settings state
  const [privacyConfig, setPrivacyConfig] = useState({
    maskNumbers: true,
    allowWhatsAppNotification: true,
    allowDirectVirtualCall: true,
    callCooldownSeconds: 120,
    smsSenderId: 'CARFND',
    emergencyBypassPin: '9988'
  });

  // Central Dynamic Pricing & GST Configuration State
  const [pricingForm, setPricingForm] = useState({
    basePrice: localStorage.getItem('sticker_price') || '25',
    gstEnabled: localStorage.getItem('carfrnd_gst_enabled') === 'true',
    gstRate: localStorage.getItem('carfrnd_gst_rate') || '0',
    customerPrice: localStorage.getItem('carfrnd_customer_price') || '450',
    mrp: localStorage.getItem('carfrnd_mrp') || '799',
    deliveryFee: localStorage.getItem('carfrnd_delivery_fee') || '0',
    customFees: []
  });
  const [pricingLoading, setPricingLoading] = useState(false);
  const [savingPricing, setSavingPricing] = useState(false);
  const [customQtyPreview, setCustomQtyPreview] = useState('100');

  // Dynamic Razorpay Payment Gateway Settings State
  const [paymentForm, setPaymentForm] = useState({
    mode: 'test', // 'test' | 'live'
    testKeyId: 'rzp_test_U84mk0LZSxL22Q',
    testKeySecret: '',
    liveKeyId: '',
    liveKeySecret: '',
    isActive: true
  });
  const [showTestSecret, setShowTestSecret] = useState(false);
  const [showLiveSecret, setShowLiveSecret] = useState(false);
  const [loadingPayment, setLoadingPayment] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);

  // Fetch Dynamic Razorpay Settings from PostgreSQL Backend API
  const fetchPaymentSettings = async () => {
    try {
      setLoadingPayment(true);
      const res = await fetch(API_ENDPOINTS.paymentSettings);
      if (res.ok) {
        const data = await res.json();
        if (data.settings) {
          setPaymentForm({
            mode: data.settings.mode || 'test',
            testKeyId: data.settings.test_key_id || 'rzp_test_U84mk0LZSxL22Q',
            testKeySecret: data.settings.test_key_secret || '',
            liveKeyId: data.settings.live_key_id || '',
            liveKeySecret: data.settings.live_key_secret || '',
            isActive: data.settings.is_active !== false
          });
        }
      }
    } catch (err) {
      console.warn('Could not fetch payment settings from server:', err);
    } finally {
      setLoadingPayment(false);
    }
  };

  const handleSavePaymentSettings = async (e) => {
    if (e) e.preventDefault();
    try {
      setSavingPayment(true);

      if (paymentForm.mode === 'live') {
        if (!paymentForm.liveKeyId.trim() || !paymentForm.liveKeySecret.trim()) {
          alert('Please enter both Live Key ID (rzp_live_...) and Live Key Secret before switching to Live Mode.');
          setSavingPayment(false);
          return;
        }
      }

      if (paymentForm.mode === 'test') {
        if (!paymentForm.testKeyId.trim() || !paymentForm.testKeySecret.trim()) {
          alert('Please enter both Test Key ID (rzp_test_...) and Test Key Secret for Test Mode.');
          setSavingPayment(false);
          return;
        }
      }

      const res = await fetch(API_ENDPOINTS.paymentSettings, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: paymentForm.mode,
          test_key_id: paymentForm.testKeyId.trim(),
          test_key_secret: paymentForm.testKeySecret.trim(),
          live_key_id: paymentForm.liveKeyId.trim(),
          live_key_secret: paymentForm.liveKeySecret.trim(),
          is_active: paymentForm.isActive
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        if (data.gatewayWarning) {
          alert(data.gatewayWarning);
        }
        showNoticeMessage(
          data.gatewayWarning
            ? `Saved [${paymentForm.mode.toUpperCase()}] keys, but Razorpay rejected authentication (401). Please update valid API keys.`
            : `Razorpay gateway verified & updated to [${paymentForm.mode.toUpperCase()}] mode! Applied live across Website, App, and Server.`
        );
      } else {
        alert(data.error || 'Failed to save payment gateway settings.');
      }
    } catch (err) {
      console.error('Error saving payment settings:', err);
      alert('Network error while saving payment settings. Please try again.');
    } finally {
      setSavingPayment(false);
    }
  };

  // Fetch Pricing Settings from PostgreSQL Backend API
  const fetchPricingSettings = async () => {
    try {
      setPricingLoading(true);
      const res = await fetch(API_ENDPOINTS.pricingSettings);
      if (res.ok) {
        const data = await res.json();
        setPricingForm({
          basePrice: String(data.base_price ?? 25),
          gstEnabled: Boolean(data.gst_enabled),
          gstRate: String(data.gst_rate ?? 0),
          customerPrice: String(data.customer_price ?? 450),
          mrp: String(data.mrp ?? 799),
          deliveryFee: String(data.delivery_fee ?? 0),
          customFees: Array.isArray(data.custom_fees) ? data.custom_fees : []
        });
        // Cache to localStorage for instant client fallback
        localStorage.setItem('sticker_price', String(data.base_price ?? 25));
        localStorage.setItem('carfrnd_sticker_price', String(data.base_price ?? 25));
        localStorage.setItem('carfrnd_gst_rate', String(data.gst_rate ?? 0));
        localStorage.setItem('carfrnd_gst_enabled', String(Boolean(data.gst_enabled)));
        localStorage.setItem('carfrnd_customer_price', String(data.customer_price ?? 450));
        localStorage.setItem('carfrnd_mrp', String(data.mrp ?? 799));
      }
    } catch (err) {
      console.warn('Could not fetch server pricing settings, using cached:', err);
    } finally {
      setPricingLoading(false);
    }
  };

  const handleSavePricing = async () => {
    try {
      setSavingPricing(true);
      const cleanBasePrice = parseFloat(pricingForm.basePrice) || 25;
      const cleanGstRate = parseFloat(pricingForm.gstRate) || 0;
      const cleanCustomerPrice = parseFloat(pricingForm.customerPrice) || 450;
      const cleanMrp = parseFloat(pricingForm.mrp) || 799;
      const cleanDeliveryFee = parseFloat(pricingForm.deliveryFee) || 0;

      const payload = {
        base_price: cleanBasePrice,
        gst_rate: cleanGstRate,
        gst_enabled: pricingForm.gstEnabled,
        customer_price: cleanCustomerPrice,
        mrp: cleanMrp,
        delivery_fee: cleanDeliveryFee,
        custom_fees: pricingForm.customFees
      };

      const res = await fetch(API_ENDPOINTS.pricingSettings, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        // Update local state and localStorage
        localStorage.setItem('sticker_price', cleanBasePrice.toString());
        localStorage.setItem('carfrnd_sticker_price', cleanBasePrice.toString());
        localStorage.setItem('carfrnd_gst_rate', cleanGstRate.toString());
        localStorage.setItem('carfrnd_gst_enabled', String(pricingForm.gstEnabled));
        localStorage.setItem('carfrnd_customer_price', cleanCustomerPrice.toString());
        localStorage.setItem('carfrnd_mrp', cleanMrp.toString());
        window.dispatchEvent(new Event('storage'));

        setSavingNotice(`Global pricing & GST rates updated in database! Applied live across dashboard, supply orders, analytics, and customer website.`);
      } else {
        const err = await res.json();
        alert('Failed to save pricing: ' + (err.error || 'Server error'));
      }
    } catch (e) {
      console.error('Error saving pricing settings:', e);
      alert('Error connecting to server. Please try again.');
    } finally {
      setSavingPricing(false);
      setTimeout(() => setSavingNotice(null), 4500);
    }
  };

  const handleAddCustomFee = () => {
    setPricingForm(prev => ({
      ...prev,
      customFees: [
        ...prev.customFees,
        { id: Date.now(), name: 'Courier & Packaging', type: 'flat', amount: '0' }
      ]
    }));
  };

  const handleRemoveCustomFee = (index) => {
    setPricingForm(prev => ({
      ...prev,
      customFees: prev.customFees.filter((_, i) => i !== index)
    }));
  };

  const handleUpdateCustomFee = (index, key, val) => {
    setPricingForm(prev => {
      const next = [...prev.customFees];
      next[index] = { ...next[index], [key]: val };
      return { ...prev, customFees: next };
    });
  };

  // Fetch reasons from backend
  const fetchReasons = async () => {
    try {
      setLoading(true);
      const res = await fetch(API_ENDPOINTS.parkingReasons);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setReasons(data);
        } else {
          setReasons(DEFAULT_REASONS);
        }
      } else {
        setReasons(DEFAULT_REASONS);
      }
    } catch (e) {
      console.warn('Using local default parking reasons:', e);
      setReasons(DEFAULT_REASONS);
    } finally {
      setLoading(false);
    }
  };

  const fetchPrivacySettings = async () => {
    try {
      const res = await fetch(API_ENDPOINTS.privacySettings);
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object' && Object.keys(data).length > 0) {
          setPrivacyConfig((prev) => ({ ...prev, ...data }));
        }
      }
    } catch (err) {
      console.warn('Could not load privacy settings:', err);
    }
  };

  const handleSavePrivacySettings = async (nextOverride = null, noticeText = 'Privacy settings saved to database.') => {
    const payload = nextOverride || privacyConfig;
    try {
      const res = await fetch(API_ENDPOINTS.privacySettings, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        showNoticeMessage(noticeText);
      }
    } catch (err) {
      console.warn('Failed saving privacy settings:', err);
    }
  };

  useEffect(() => {
    fetchReasons();
    fetchPricingSettings();
    fetchPaymentSettings();
    fetchPrivacySettings();
  }, []);

  const handleOpenAddModal = () => {
    setEditingReason(null);
    setFormData({
      title: '',
      description: '',
      category: 'Obstruction',
      severity: 'Medium',
      icon: 'Car',
      isActive: true,
      sortOrder: reasons.length + 1
    });
    setModalOpen(true);
  };

  const handleOpenEditModal = (reason) => {
    setEditingReason(reason);
    setFormData({
      title: reason.title,
      description: reason.description || '',
      category: reason.category || 'General',
      severity: reason.severity || 'Medium',
      icon: reason.icon || 'Car',
      isActive: reason.is_active !== undefined ? reason.is_active : true,
      sortOrder: reason.sort_order || 1
    });
    setModalOpen(true);
  };

  const handleSaveReason = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    try {
      if (editingReason) {
        // Update
        const url = API_ENDPOINTS.parkingReasonById(editingReason.id);
        const res = await fetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formData.title,
            description: formData.description,
            category: formData.category,
            severity: formData.severity,
            icon: formData.icon,
            is_active: formData.isActive,
            sort_order: formData.sortOrder
          })
        });
        if (res.ok) {
          const updated = await res.json();
          setReasons(prev => prev.map(r => r.id === editingReason.id ? updated : r));
        } else {
          // Local fallback
          setReasons(prev => prev.map(r => r.id === editingReason.id ? { ...r, ...formData, is_active: formData.isActive, sort_order: formData.sortOrder } : r));
        }
      } else {
        // Create new
        const res = await fetch(API_ENDPOINTS.parkingReasons, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formData.title,
            description: formData.description,
            category: formData.category,
            severity: formData.severity,
            icon: formData.icon,
            isActive: formData.isActive,
            sortOrder: formData.sortOrder
          })
        });
        if (res.ok) {
          const created = await res.json();
          setReasons(prev => [...prev, created]);
        } else {
          // Local fallback
          const newLocal = {
            id: `pr-${Date.now()}`,
            code: formData.title.trim().toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 20),
            ...formData,
            is_active: formData.isActive,
            sort_order: formData.sortOrder
          };
          setReasons(prev => [...prev, newLocal]);
        }
      }
      setModalOpen(false);
      showNoticeMessage('Parking issue reason saved successfully!');
    } catch (err) {
      console.error('Error saving reason:', err);
      setModalOpen(false);
    }
  };

  const handleToggleActive = async (reason) => {
    const newStatus = !(reason.is_active !== undefined ? reason.is_active : true);
    // Optimistic update
    setReasons(prev => prev.map(r => r.id === reason.id ? { ...r, is_active: newStatus } : r));

    try {
      await fetch(API_ENDPOINTS.parkingReasonById(reason.id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: newStatus })
      });
    } catch (e) {
      console.warn('Toggle active offline fallback:', e);
    }
  };

  const handleDeleteReason = async (id) => {
    if (!window.confirm('Are you sure you want to delete this parking issue reason?')) return;
    setReasons(prev => prev.filter(r => r.id !== id));
    try {
      await fetch(API_ENDPOINTS.parkingReasonById(id), { method: 'DELETE' });
      showNoticeMessage('Parking issue reason deleted.');
    } catch (e) {
      console.warn('Delete offline fallback:', e);
    }
  };

  const showNoticeMessage = (msg) => {
    setSavingNotice(msg);
    setTimeout(() => setSavingNotice(null), 3000);
  };

  const getCategoryBadgeColor = (cat) => {
    switch (cat?.toLowerCase()) {
      case 'obstruction': return { bg: '#FEF2F2', color: '#DC2626', border: '#FECACA' };
      case 'violation': return { bg: '#FFF7ED', color: '#EA580C', border: '#FFEDD5' };
      case 'security': return { bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE' };
      case 'maintenance': return { bg: '#ECFDF5', color: '#059669', border: '#A7F3D0' };
      case 'urgent need': return { bg: '#FAF5FF', color: '#9333EA', border: '#E9D5FF' };
      default: return { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
    }
  };

  const getSeverityBadge = (sev) => {
    switch (sev?.toLowerCase()) {
      case 'urgent': return { bg: '#EF4444', text: '#FFFFFF', label: 'Urgent' };
      case 'high': return { bg: '#F97316', text: '#FFFFFF', label: 'High Priority' };
      case 'medium': return { bg: '#3B82F6', text: '#FFFFFF', label: 'Medium' };
      default: return { bg: '#64748B', text: '#FFFFFF', label: 'Low' };
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="page-header-row">
        <div>
          <h1 className="page-title">CarFrnd System & Operations Settings</h1>
          <p className="page-subtitle">
            Manage bystander parking issue reasons, WhatsApp alert routing, customer privacy protection, and operational policies.
          </p>
        </div>
        {savingNotice && (
          <div style={{
            background: '#ECFDF5',
            color: '#065F46',
            border: '1px solid #A7F3D0',
            padding: '8px 16px',
            borderRadius: 8,
            fontSize: '0.84rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: 6
          }}>
            <CheckCircle2 size={16} />
            <span>{savingNotice}</span>
          </div>
        )}
      </div>

      {/* Settings Navigation Tabs */}
      <div className="filter-tabs" style={{ marginBottom: 24 }}>
        <button
          className={`filter-tab-btn ${activeTab === 'parking-reasons' ? 'active' : ''}`}
          onClick={() => setActiveTab('parking-reasons')}
        >
          <ShieldAlert size={14} style={{ display: 'inline', marginRight: 6 }} />
          Parking Issue Reasons ({reasons.length})
        </button>
        <button
          className={`filter-tab-btn ${activeTab === 'privacy-gateway' ? 'active' : ''}`}
          onClick={() => setActiveTab('privacy-gateway')}
        >
          <Lock size={14} style={{ display: 'inline', marginRight: 6 }} />
          Privacy & Contact Masking
        </button>
        <button
          className={`filter-tab-btn ${activeTab === 'operational-rules' ? 'active' : ''}`}
          onClick={() => setActiveTab('operational-rules')}
        >
          <Sliders size={14} style={{ display: 'inline', marginRight: 6 }} />
          Operations & Defaults
        </button>
        <button
          className={`filter-tab-btn ${activeTab === 'pricing-config' ? 'active' : ''}`}
          onClick={() => setActiveTab('pricing-config')}
        >
          <Sparkles size={14} style={{ display: 'inline', marginRight: 6 }} />
          Pricing & Config
        </button>
        <button
          className={`filter-tab-btn ${activeTab === 'payment-gateway' ? 'active' : ''}`}
          onClick={() => setActiveTab('payment-gateway')}
        >
          <CreditCard size={14} style={{ display: 'inline', marginRight: 6 }} />
          Razorpay Payment Gateway
        </button>
        <button
          className={`filter-tab-btn ${activeTab === 'website-orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('website-orders')}
        >
          <Truck size={14} style={{ display: 'inline', marginRight: 6 }} />
          Website Orders &amp; Stock Popup
        </button>
      </div>

      {/* Tab 1: Parking Issue Reasons Management */}
      {activeTab === 'parking-reasons' && (
        <div>
          {/* Top description card with Add button */}
          <div className="dashboard-card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: '0 0 4px 0' }}>
                  Researched Parking & Safety Issues Catalog
                </h3>
                <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0, maxWidth: 640 }}>
                  These reasons are presented to anyone scanning a CarFrnd QR tag on an outside vehicle. They allow instant one-tap emergency alerts and masked WhatsApp/Voice calling to the owner without revealing private numbers.
                </p>
              </div>
              <button className="btn-primary" onClick={handleOpenAddModal} style={{ gap: 6 }}>
                <Plus size={16} />
                <span>Add Parking Reason</span>
              </button>
            </div>
          </div>

          {/* List of Reasons Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 16 }}>
            {reasons.map((reason, idx) => {
              const catStyle = getCategoryBadgeColor(reason.category);
              const sevBadge = getSeverityBadge(reason.severity);
              const isActive = reason.is_active !== undefined ? reason.is_active : true;

              return (
                <div 
                  key={reason.id || idx}
                  className="dashboard-card"
                  style={{
                    padding: 20,
                    borderRadius: 14,
                    border: `1.5px solid ${isActive ? '#E2E8F0' : '#F1F5F9'}`,
                    background: isActive ? '#FFFFFF' : '#F8FAFC',
                    opacity: isActive ? 1 : 0.7,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
                  }}
                >
                  <div>
                    {/* Top Row: Icon, Category & Status Toggle */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 38,
                          height: 38,
                          borderRadius: 10,
                          background: catStyle.bg,
                          color: catStyle.color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: `1px solid ${catStyle.border}`
                        }}>
                          {reason.icon === 'Car' && <Car size={20} />}
                          {reason.icon === 'ShieldAlert' && <ShieldAlert size={20} />}
                          {reason.icon === 'Bell' && <Bell size={20} />}
                          {reason.icon === 'Sparkles' && <Sparkles size={20} />}
                          {reason.icon === 'Truck' && <Truck size={20} />}
                          {reason.icon === 'AlertTriangle' && <AlertTriangle size={20} />}
                        </div>
                        <div>
                          <span style={{
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: 6,
                            background: catStyle.bg,
                            color: catStyle.color,
                            border: `1px solid ${catStyle.border}`,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em'
                          }}>
                            {reason.category || 'General'}
                          </span>
                        </div>
                      </div>

                      {/* Active Toggle & Severity */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 6,
                          background: sevBadge.bg,
                          color: sevBadge.text
                        }}>
                          {sevBadge.label}
                        </span>
                        <button
                          onClick={() => handleToggleActive(reason)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: isActive ? '#10B981' : '#94A3B8',
                            padding: 0,
                            display: 'flex',
                            alignItems: 'center'
                          }}
                          title={isActive ? 'Deactivate Reason' : 'Activate Reason'}
                        >
                          {isActive ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                        </button>
                      </div>
                    </div>

                    {/* Title and Description */}
                    <h4 style={{
                      fontSize: '1rem',
                      fontWeight: 800,
                      color: '#0F172A',
                      margin: '0 0 6px 0',
                      letterSpacing: '-0.01em'
                    }}>
                      {reason.title}
                    </h4>
                    <p style={{
                      fontSize: '0.82rem',
                      color: '#64748B',
                      margin: '0 0 16px 0',
                      lineHeight: 1.45
                    }}>
                      {reason.description}
                    </p>
                  </div>

                  {/* Footer Row: Code & Actions */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: 12,
                    borderTop: '1px solid #EDF2F7',
                    marginTop: 8
                  }}>
                    <span style={{
                      fontSize: '0.72rem',
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      color: '#94A3B8',
                      background: '#F1F5F9',
                      padding: '2px 6px',
                      borderRadius: 4
                    }}>
                      {reason.code || `REASON_${idx + 1}`}
                    </span>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn-secondary"
                        onClick={() => handleOpenEditModal(reason)}
                        style={{ padding: '5px 10px', fontSize: '0.76rem', gap: 4 }}
                        title="Edit Reason"
                      >
                        <Edit3 size={13} />
                        <span>Edit</span>
                      </button>
                      <button
                        className="btn-secondary"
                        onClick={() => handleDeleteReason(reason.id)}
                        style={{ padding: '5px 8px', fontSize: '0.76rem', color: '#EF4444', borderColor: '#FECACA' }}
                        title="Delete Reason"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Privacy & Twilio Masking Settings */}
      {activeTab === 'privacy-gateway' && (
        <div className="dashboard-card" style={{ maxWidth: 800 }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', marginBottom: 6 }}>
            Privacy Protection & Voice Gateway Configuration
          </h3>
          <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: 24 }}>
            Control how bystander phone calls and SMS notifications are routed without exposing customer personal mobile numbers.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Setting 1 */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: '#F8FAFC', borderRadius: 10, border: '1px solid #E2E8F0' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0F172A' }}>Zero-Leak Mobile Number Masking</div>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>Replace real phone numbers with virtual proxy IDs for all bystander web scans</div>
              </div>
              <button 
                type="button"
                onClick={() => {
                  const next = { ...privacyConfig, maskNumbers: !privacyConfig.maskNumbers };
                  setPrivacyConfig(next);
                  handleSavePrivacySettings(next, `Mobile number masking ${next.maskNumbers ? 'enabled' : 'disabled'}.`);
                }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: privacyConfig.maskNumbers ? '#10B981' : '#94A3B8' }}
              >
                {privacyConfig.maskNumbers ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
              </button>
            </div>

            {/* Setting 2 */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: '#F8FAFC', borderRadius: 10, border: '1px solid #E2E8F0' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0F172A' }}>WhatsApp Instant Emergency Dispatch</div>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>Dispatch high-priority WhatsApp template message when bystander chooses parking alert</div>
              </div>
              <button 
                type="button"
                onClick={() => {
                  const next = { ...privacyConfig, allowWhatsAppNotification: !privacyConfig.allowWhatsAppNotification };
                  setPrivacyConfig(next);
                  handleSavePrivacySettings(next, `Instant emergency dispatch ${next.allowWhatsAppNotification ? 'enabled' : 'disabled'}.`);
                }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: privacyConfig.allowWhatsAppNotification ? '#10B981' : '#94A3B8' }}
              >
                {privacyConfig.allowWhatsAppNotification ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
              </button>
            </div>

            {/* Setting 3 */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: '#F8FAFC', borderRadius: 10, border: '1px solid #E2E8F0' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0F172A' }}>Rate Limit & Abuse Cooldown (Seconds)</div>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>Minimum seconds between repeated call attempts from the same IP or device</div>
              </div>
              <input
                type="number"
                value={privacyConfig.callCooldownSeconds}
                onChange={(e) => setPrivacyConfig({ ...privacyConfig, callCooldownSeconds: parseInt(e.target.value, 10) || 60 })}
                style={{ width: 80, padding: '6px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontWeight: 700 }}
              />
            </div>
          </div>

          <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="btn-primary" onClick={() => handleSavePrivacySettings()}>
              <Save size={16} />
              <span>Save Gateway Settings</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Operations & System Defaults */}
      {activeTab === 'operational-rules' && (
        <div className="dashboard-card" style={{ maxWidth: 800 }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', marginBottom: 6 }}>
            Operational Defaults & Serial Numbering
          </h3>
          <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: 24 }}>
            System-wide parameters for QR serial prefixes, dealer onboarding, and automated sticker generation.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                Dealer Tag Prefix
              </label>
              <input
                type="text"
                value="CFD"
                disabled
                style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', background: '#F8FAFC', fontWeight: 700, color: '#0B3C95' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                Vendor / Detailing Studio Prefix
              </label>
              <input
                type="text"
                value="CFV"
                disabled
                style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #E2E8F0', background: '#F8FAFC', fontWeight: 700, color: '#0B3C95' }}
              />
            </div>
          </div>

          <div style={{ padding: '14px 16px', background: '#EFF6FF', borderRadius: 10, border: '1px solid #BFDBFE', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Info size={20} color="#0B3C95" />
            <div style={{ fontSize: '0.82rem', color: '#1E3A8A', lineHeight: 1.4 }}>
              <strong>Multi-format QR engine active:</strong> Generates tamper-proof QR codes with cryptographic salts. Printable in both standard <strong>A4 sheet</strong> (8 stickers) and industrial <strong>A3 sheet</strong> (15 stickers).
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Comprehensive Dynamic Pricing & Tax Engine */}
      {activeTab === 'pricing-config' && (
        <div className="settings-card" style={{ maxWidth: 860, margin: '0 auto', padding: '24px 28px' }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: '#FFF0F6',
                border: '1.5px solid #FFD6E8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FF2B85'
              }}>
                <QrCode size={24} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                  CarFrnd Smart QR Sticker Master Pricing & Tax Control
                </h3>
                <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 600 }}>
                  Central Master Rate Engine — Single source of truth for all orders, analytics, and website
                </span>
              </div>
            </div>

            <button
              onClick={fetchPricingSettings}
              disabled={pricingLoading}
              className="btn-secondary"
              style={{ fontSize: '0.78rem', padding: '6px 12px' }}
              title="Reload pricing from database"
            >
              <RefreshCw size={14} className={pricingLoading ? 'spin-animation' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          <p style={{ fontSize: '0.84rem', color: '#64748B', marginBottom: 24, lineHeight: 1.6, background: '#F8FAFC', padding: '12px 16px', borderRadius: 10, border: '1px solid #E2E8F0' }}>
            <Info size={16} color="#0B3C95" style={{ display: 'inline', verticalAlign: '-3px', marginRight: 6 }} />
            Configure official rates for the CarFrnd Smart Vehicle QR Sticker here. Changes persist directly into the database and dynamically apply across all Representative order flows, batch generation, dashboard revenue analytics, and the public customer website.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 20, marginBottom: 24 }}>
            {/* 1. Base Unit Procurement / Supply Rate */}
            <div style={{ background: '#FFFFFF', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <IndianRupee size={18} color="#FF2B85" />
                <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800, color: '#0F172A' }}>
                  Base Unit Supply Rate (₹ / Tag) *
                </h4>
              </div>
              <p style={{ fontSize: '0.76rem', color: '#64748B', marginBottom: 14 }}>
                Base unit cost before taxes for inventory stock, State Reps, and Zone Rep bulk supply orders.
              </p>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontWeight: 800, color: '#64748B', fontSize: '1.15rem' }}>
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={pricingForm.basePrice}
                  onChange={(e) => setPricingForm({ ...pricingForm, basePrice: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '11px 14px 11px 34px',
                    borderRadius: 8,
                    border: '1.5px solid #CBD5E1',
                    fontSize: '1.15rem',
                    fontWeight: 800,
                    color: '#0F172A',
                    outline: 'none'
                  }}
                  placeholder="25"
                />
              </div>
            </div>

            {/* 2. Customer Website Retail Selling Price */}
            <div style={{ background: '#FFFFFF', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Globe size={18} color="#0B3C95" />
                <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 800, color: '#0F172A' }}>
                  Customer Website Retail Price (₹) *
                </h4>
              </div>
              <p style={{ fontSize: '0.76rem', color: '#64748B', marginBottom: 14 }}>
                Retail selling price displayed directly on the public customer website (<code style={{ background: '#F1F5F9', padding: '2px 5px', borderRadius: 4 }}>carfrndweb</code>).
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#64748B', marginBottom: 4 }}>
                    Selling Price (₹)
                  </label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontWeight: 800, color: '#64748B' }}>₹</span>
                    <input
                      type="number"
                      min="0"
                      value={pricingForm.customerPrice}
                      onChange={(e) => setPricingForm({ ...pricingForm, customerPrice: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 12px 9px 28px',
                        borderRadius: 8,
                        border: '1.5px solid #CBD5E1',
                        fontSize: '1rem',
                        fontWeight: 800,
                        color: '#0F172A'
                      }}
                      placeholder="450"
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#64748B', marginBottom: 4 }}>
                    Strike-through MRP (₹)
                  </label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontWeight: 800, color: '#64748B' }}>₹</span>
                    <input
                      type="number"
                      min="0"
                      value={pricingForm.mrp}
                      onChange={(e) => setPricingForm({ ...pricingForm, mrp: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 12px 9px 28px',
                        borderRadius: 8,
                        border: '1.5px solid #CBD5E1',
                        fontSize: '1rem',
                        fontWeight: 700,
                        color: '#64748B'
                      }}
                      placeholder="799"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. GST & Tax Engine Configuration */}
          <div style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: 20, marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0B3C95' }}>
                  <Percent size={18} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#0F172A' }}>
                    GST Tax Adding Option & Percentage
                  </h4>
                  <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                    Configure GST applicability and customize tax rate without hardcoded restrictions
                  </span>
                </div>
              </div>

              {/* Enable / Disable Toggle */}
              <button
                type="button"
                onClick={() => setPricingForm({ ...pricingForm, gstEnabled: !pricingForm.gstEnabled })}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 14px',
                  borderRadius: 20,
                  border: '1.5px solid',
                  borderColor: pricingForm.gstEnabled ? '#10B981' : '#CBD5E1',
                  background: pricingForm.gstEnabled ? '#ECFDF5' : '#FFFFFF',
                  color: pricingForm.gstEnabled ? '#059669' : '#64748B',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer'
                }}
              >
                {pricingForm.gstEnabled ? <ToggleRight size={18} color="#059669" /> : <ToggleLeft size={18} color="#94A3B8" />}
                <span>{pricingForm.gstEnabled ? 'GST Enabled' : 'GST Exempt / Disabled'}</span>
              </button>
            </div>

            {pricingForm.gstEnabled && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 14 }}>
                  <div style={{ position: 'relative', width: 140 }}>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={pricingForm.gstRate}
                      onChange={(e) => setPricingForm({ ...pricingForm, gstRate: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '9px 34px 9px 12px',
                        borderRadius: 8,
                        border: '1.5px solid #CBD5E1',
                        fontSize: '1.1rem',
                        fontWeight: 800,
                        color: '#0F172A'
                      }}
                      placeholder="18"
                    />
                    <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', fontWeight: 800, color: '#64748B' }}>%</span>
                  </div>

                  {/* Standard Presets */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {['0', '5', '12', '18', '28'].map(rate => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setPricingForm({ ...pricingForm, gstRate: rate })}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 6,
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          border: pricingForm.gstRate === rate ? '1.5px solid #0B3C95' : '1px solid #CBD5E1',
                          background: pricingForm.gstRate === rate ? '#EEF2FF' : '#FFFFFF',
                          color: pricingForm.gstRate === rate ? '#0B3C95' : '#475569'
                        }}
                      >
                        {rate}% GST
                      </button>
                    ))}
                  </div>
                </div>

                {/* Calculation Breakdown Pill */}
                {(() => {
                  const b = parseFloat(pricingForm.basePrice) || 0;
                  const gRate = parseFloat(pricingForm.gstRate) || 0;
                  const gAmt = (b * gRate) / 100;
                  const net = b + gAmt;
                  return (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: '#FFFFFF', padding: '8px 14px', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: '0.8rem' }}>
                      <span style={{ color: '#64748B' }}>Single Tag Supply Breakdown:</span>
                      <strong style={{ color: '#0F172A' }}>Base ₹{b.toFixed(2)}</strong>
                      <span style={{ color: '#94A3B8' }}>+</span>
                      <strong style={{ color: '#059669' }}>{gRate}% GST (₹{gAmt.toFixed(2)})</strong>
                      <span style={{ color: '#94A3B8' }}>=</span>
                      <strong style={{ color: '#FF2B85', fontSize: '0.92rem' }}>₹{net.toFixed(2)} / tag</strong>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* 4. Future Flexibility: Extensible Custom Fees / Levies */}
          <div style={{ background: '#FFFFFF', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: 20, marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#0F172A' }}>
                  Extensible Additional Fees & Levies
                </h4>
                <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                  Add custom statutory cess, shipping rates, or verification charges anytime without code modifications
                </span>
              </div>
              <button
                type="button"
                onClick={handleAddCustomFee}
                className="btn-secondary"
                style={{ fontSize: '0.78rem', padding: '6px 12px' }}
              >
                <Plus size={14} />
                <span>Add Custom Fee</span>
              </button>
            </div>

            {pricingForm.customFees.length === 0 ? (
              <div style={{ padding: '16px', textAlign: 'center', background: '#F8FAFC', borderRadius: 8, border: '1px dashed #CBD5E1', color: '#94A3B8', fontSize: '0.8rem' }}>
                No additional fees configured. Standard Base Price + GST is applied. Click "Add Custom Fee" to define special fees.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {pricingForm.customFees.map((fee, idx) => (
                  <div key={fee.id || idx} style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#F8FAFC', padding: '10px 14px', borderRadius: 8, border: '1px solid #E2E8F0', flexWrap: 'wrap' }}>
                    <div style={{ flex: 2, minWidth: 160 }}>
                      <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#64748B', marginBottom: 3 }}>Fee Name</label>
                      <input
                        type="text"
                        value={fee.name}
                        onChange={(e) => handleUpdateCustomFee(idx, 'name', e.target.value)}
                        placeholder="e.g. Courier & Packaging"
                        style={{ width: '100%', padding: '6px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                      />
                    </div>
                    <div style={{ width: 120 }}>
                      <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#64748B', marginBottom: 3 }}>Type</label>
                      <select
                        value={fee.type}
                        onChange={(e) => handleUpdateCustomFee(idx, 'type', e.target.value)}
                        style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.82rem' }}
                      >
                        <option value="flat">Flat ₹ / unit</option>
                        <option value="percent">% of Base</option>
                      </select>
                    </div>
                    <div style={{ width: 110 }}>
                      <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#64748B', marginBottom: 3 }}>Amount</label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={fee.amount}
                        onChange={(e) => handleUpdateCustomFee(idx, 'amount', e.target.value)}
                        style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.82rem', fontWeight: 700 }}
                      />
                    </div>
                    <div style={{ paddingTop: 18 }}>
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomFee(idx)}
                        style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer', padding: 6 }}
                        title="Delete fee"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 5. Live Projections with 100% Dynamic Formula */}
          <div style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: 18, marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.88rem' }}>
                Live Bulk Order Value Projections (Calculated Live):
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>Custom Qty:</span>
                <input
                  type="number"
                  min="1"
                  value={customQtyPreview}
                  onChange={(e) => setCustomQtyPreview(e.target.value)}
                  style={{ width: 80, padding: '4px 8px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.78rem', fontWeight: 700 }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
              {[
                250,
                500,
                1000,
                parseInt(customQtyPreview, 10) || 100
              ].map((qty, i) => {
                const bPrice = parseFloat(pricingForm.basePrice) || 0;
                const gRate = pricingForm.gstEnabled ? (parseFloat(pricingForm.gstRate) || 0) : 0;
                const sub = Math.round(qty * bPrice);
                const gAmt = Math.round((sub * gRate) / 100);
                let fees = 0;
                pricingForm.customFees.forEach(f => {
                  const val = parseFloat(f.amount) || 0;
                  if (f.type === 'percent') {
                    fees += Math.round((sub * val) / 100);
                  } else {
                    fees += Math.round(val * qty);
                  }
                });
                const total = sub + gAmt + fees;

                return (
                  <div key={`${qty}-${i}`} style={{ background: '#FFFFFF', padding: '12px 14px', borderRadius: 10, border: '1px solid #CBD5E1', display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div style={{ color: '#0B3C95', fontSize: '0.76rem', fontWeight: 800 }}>
                      {qty.toLocaleString()} units {i === 3 ? '(Custom)' : ''}
                    </div>
                    <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#0F172A' }}>
                      ₹{total.toLocaleString()}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                      Sub: ₹{sub.toLocaleString()} | GST: ₹{gAmt.toLocaleString()}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Save Action */}
          <button
            type="button"
            className="btn-primary"
            onClick={handleSavePricing}
            disabled={savingPricing}
            style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: '0.95rem', fontWeight: 800 }}
          >
            {savingPricing ? (
              <>
                <RefreshCw size={18} className="spin-animation" />
                <span>Saving Pricing to Database...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={18} />
                <span>Save &amp; Apply Master Pricing &amp; GST Globally</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Tab 5: Dynamic Razorpay Payment Gateway Settings */}
      {activeTab === 'payment-gateway' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Header Description Card */}
          <div className="dashboard-card" style={{ padding: '24px 28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <div style={{ background: '#FFF0F6', padding: '8px', borderRadius: 10 }}>
                    <CreditCard size={22} color="#FF2B85" />
                  </div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                    Razorpay Payment Gateway Configuration
                  </h3>
                </div>
                <p style={{ fontSize: '0.84rem', color: '#64748B', margin: 0, maxWidth: 700, lineHeight: 1.5 }}>
                  Manage and switch your Razorpay API credentials dynamically. All updates are committed directly to the PostgreSQL database — switching between <strong>Test Mode</strong> and <strong>Live Production</strong> takes effect immediately across the Website, Mobile App, and Express Backend without restarting the server.
                </p>
              </div>

              {/* Live Status Pill */}
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 16px',
                borderRadius: 24,
                background: paymentForm.mode === 'live' ? '#ECFDF5' : '#FFFBEB',
                border: `1.5px solid ${paymentForm.mode === 'live' ? '#A7F3D0' : '#FDE68A'}`,
                color: paymentForm.mode === 'live' ? '#065F46' : '#92400E',
                fontSize: '0.82rem',
                fontWeight: 700
              }}>
                <span style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: paymentForm.mode === 'live' ? '#10B981' : '#F59E0B',
                  boxShadow: `0 0 8px ${paymentForm.mode === 'live' ? '#10B981' : '#F59E0B'}`
                }}></span>
                <span>Active Mode: {paymentForm.mode === 'live' ? 'LIVE PRODUCTION' : 'TEST SANDBOX'}</span>
              </div>
            </div>
          </div>

          {/* Environment Mode Selector (Radio Cards) */}
          <div className="dashboard-card" style={{ padding: '24px 28px' }}>
            <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sliders size={18} color="#FF2B85" />
              <span>Select Active Environment Mode</span>
            </h4>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {/* Option 1: Test Sandbox */}
              <div
                onClick={() => setPaymentForm(prev => ({ ...prev, mode: 'test' }))}
                style={{
                  border: `2px solid ${paymentForm.mode === 'test' ? '#FF2B85' : '#E2E8F0'}`,
                  background: paymentForm.mode === 'test' ? '#FFF0F6' : '#FFFFFF',
                  borderRadius: 14,
                  padding: '20px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: paymentForm.mode === 'test' ? '0 4px 14px rgba(255, 43, 133, 0.12)' : 'none'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="radio"
                      name="payment_mode"
                      checked={paymentForm.mode === 'test'}
                      onChange={() => setPaymentForm(prev => ({ ...prev, mode: 'test' }))}
                      style={{ accentColor: '#FF2B85', width: 18, height: 18, cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>
                      Test Mode (Sandbox Simulation)
                    </span>
                  </div>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 10,
                    background: '#FEF3C7',
                    color: '#92400E'
                  }}>
                    QA &amp; Verification
                  </span>
                </div>
                <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '6px 0 0 28px', lineHeight: 1.4 }}>
                  Use Razorpay test keys for local development, internal QA, and testing orders with test card numbers without actual financial transactions.
                </p>
              </div>

              {/* Option 2: Live Production */}
              <div
                onClick={() => setPaymentForm(prev => ({ ...prev, mode: 'live' }))}
                style={{
                  border: `2px solid ${paymentForm.mode === 'live' ? '#10B981' : '#E2E8F0'}`,
                  background: paymentForm.mode === 'live' ? '#ECFDF5' : '#FFFFFF',
                  borderRadius: 14,
                  padding: '20px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: paymentForm.mode === 'live' ? '0 4px 14px rgba(16, 185, 129, 0.15)' : 'none'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="radio"
                      name="payment_mode"
                      checked={paymentForm.mode === 'live'}
                      onChange={() => setPaymentForm(prev => ({ ...prev, mode: 'live' }))}
                      style={{ accentColor: '#10B981', width: 18, height: 18, cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>
                      Live Production Mode
                    </span>
                  </div>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 10,
                    background: '#D1FAE5',
                    color: '#065F46'
                  }}>
                    Real Money Checkout
                  </span>
                </div>
                <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '6px 0 0 28px', lineHeight: 1.4 }}>
                  Real customer transactions. Accepts live UPI (GPay, PhonePe, Paytm), Debit/Credit Cards, and NetBanking settled directly into your verified bank account.
                </p>
              </div>
            </div>
          </div>

          {/* Dual Credential Panels */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {/* 1. Test Mode Credentials Box */}
            <div className="dashboard-card" style={{
              padding: '24px 26px',
              border: paymentForm.mode === 'test' ? '1.5px solid #FF2B85' : '1px solid #E2E8F0',
              background: '#FFFFFF'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Key size={18} color="#FF2B85" />
                  <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0F172A' }}>
                    1. Test Mode Credentials
                  </h4>
                </div>
                {paymentForm.mode === 'test' && (
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, background: '#FFF0F6', color: '#FF2B85', padding: '3px 8px', borderRadius: 8 }}>
                    Currently Active
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Test Key ID <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={paymentForm.testKeyId}
                    onChange={(e) => setPaymentForm(prev => ({ ...prev, testKeyId: e.target.value }))}
                    placeholder="e.g. rzp_test_U84mk0LZSxL22Q"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '1.5px solid #CBD5E1',
                      fontSize: '0.85rem',
                      fontFamily: 'monospace',
                      fontWeight: 600,
                      color: '#0F172A',
                      background: '#F8FAFC'
                    }}
                  />
                  <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                    Public key exposed to Website &amp; App checkout during test mode.
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Test Key Secret <span style={{ color: '#EF4444' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showTestSecret ? 'text' : 'password'}
                      value={paymentForm.testKeySecret}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, testKeySecret: e.target.value }))}
                      placeholder="Enter Razorpay Test Key Secret"
                      style={{
                        width: '100%',
                        padding: '10px 40px 10px 12px',
                        borderRadius: 8,
                        border: '1.5px solid #CBD5E1',
                        fontSize: '0.85rem',
                        fontFamily: 'monospace',
                        fontWeight: 600,
                        color: '#0F172A',
                        background: '#F8FAFC'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowTestSecret(!showTestSecret)}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#64748B',
                        padding: 4
                      }}
                    >
                      {showTestSecret ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                    Used on server for HMAC-SHA256 test payment signature verification.
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Live Production Credentials Box */}
            <div className="dashboard-card" style={{
              padding: '24px 26px',
              border: paymentForm.mode === 'live' ? '1.5px solid #10B981' : '1px solid #E2E8F0',
              background: '#FFFFFF'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={18} color="#10B981" />
                  <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0F172A' }}>
                    2. Live Production Credentials
                  </h4>
                </div>
                {paymentForm.mode === 'live' && (
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, background: '#ECFDF5', color: '#065F46', padding: '3px 8px', borderRadius: 8 }}>
                    Currently Active
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Live Key ID {paymentForm.mode === 'live' && <span style={{ color: '#EF4444' }}>*</span>}
                  </label>
                  <input
                    type="text"
                    value={paymentForm.liveKeyId}
                    onChange={(e) => setPaymentForm(prev => ({ ...prev, liveKeyId: e.target.value }))}
                    placeholder="rzp_live_xxxxxxxxxxxxxxxx"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '1.5px solid #CBD5E1',
                      fontSize: '0.85rem',
                      fontFamily: 'monospace',
                      fontWeight: 600,
                      color: '#0F172A',
                      background: '#F8FAFC'
                    }}
                  />
                  <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                    From Razorpay Dashboard &gt; Account &amp; Settings &gt; API Keys (Live Mode).
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                    Live Key Secret {paymentForm.mode === 'live' && <span style={{ color: '#EF4444' }}>*</span>}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showLiveSecret ? 'text' : 'password'}
                      value={paymentForm.liveKeySecret}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, liveKeySecret: e.target.value }))}
                      placeholder="Enter Razorpay Live Key Secret"
                      style={{
                        width: '100%',
                        padding: '10px 40px 10px 12px',
                        borderRadius: 8,
                        border: '1.5px solid #CBD5E1',
                        fontSize: '0.85rem',
                        fontFamily: 'monospace',
                        fontWeight: 600,
                        color: '#0F172A',
                        background: '#F8FAFC'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLiveSecret(!showLiveSecret)}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#64748B',
                        padding: 4
                      }}
                    >
                      {showLiveSecret ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 4 }}>
                    Live secret used to cryptographically authenticate actual customer payments.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Active Public Key Broadcast Info Card */}
          <div style={{
            background: '#F8FAFC',
            border: '1.5px solid #E2E8F0',
            borderRadius: 14,
            padding: '18px 22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ background: '#EEF2FF', padding: 8, borderRadius: 8 }}>
                <Globe size={18} color="#4F46E5" />
              </div>
              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0F172A' }}>
                  Live Client Broadcast Key
                </div>
                <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: 2 }}>
                  Endpoint <code>/api/payments/key</code> automatically delivers this active public Key ID to <strong>carfrndweb</strong> and <strong>carfrndapp</strong>.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <code style={{
                background: '#FFFFFF',
                border: '1.5px solid #CBD5E1',
                padding: '6px 12px',
                borderRadius: 8,
                fontSize: '0.82rem',
                fontWeight: 700,
                color: paymentForm.mode === 'live' ? '#059669' : '#D97706',
                fontFamily: 'monospace'
              }}>
                {paymentForm.mode === 'live' ? (paymentForm.liveKeyId || 'Not configured') : paymentForm.testKeyId}
              </code>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 4 }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={fetchPaymentSettings}
              disabled={loadingPayment || savingPayment}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '12px 20px', fontSize: '0.88rem', fontWeight: 700 }}
            >
              <RotateCcw size={16} />
              <span>Discard / Reload</span>
            </button>

            <button
              type="button"
              className="btn-primary"
              onClick={handleSavePaymentSettings}
              disabled={savingPayment}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 28px',
                fontSize: '0.92rem',
                fontWeight: 800,
                background: paymentForm.mode === 'live' ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)' : 'linear-gradient(135deg, #FF2B85 0%, #D81B60 100%)',
                boxShadow: paymentForm.mode === 'live' ? '0 4px 14px rgba(16, 185, 129, 0.3)' : '0 4px 14px rgba(255, 43, 133, 0.3)'
              }}
            >
              {savingPayment ? (
                <>
                  <RefreshCw size={17} className="spin-animation" />
                  <span>Saving Razorpay Settings...</span>
                </>
              ) : (
                <>
                  <Save size={17} />
                  <span>Save &amp; Activate {paymentForm.mode === 'live' ? 'Live Production' : 'Test Sandbox'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'website-orders' && (
        <div style={{ maxWidth: 860 }}>
          <WebsiteOrdersControlCard defaultExpanded={true} />
        </div>
      )}

      {/* Add / Edit Parking Reason Modal */}
      {modalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 99999,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20
        }}>
          <div style={{
            width: '100%',
            maxWidth: 520,
            background: '#FFFFFF',
            borderRadius: 16,
            padding: 24,
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldAlert size={20} color="#FF2B85" />
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
                  {editingReason ? 'Edit Parking Reason' : 'Add New Parking Reason'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveReason} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', marginBottom: 4 }}>
                  Reason Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Blocking Private Gate / Exit"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.9rem', fontWeight: 600 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', marginBottom: 4 }}>
                  Explanation & Guidance
                </label>
                <textarea
                  rows={3}
                  placeholder="Helpful message shown to scanner explaining why the car owner is being pinged..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', marginBottom: 4 }}>
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: 600 }}
                  >
                    <option value="Obstruction">Obstruction</option>
                    <option value="Violation">Violation</option>
                    <option value="Security">Security</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Incident">Incident</option>
                    <option value="Urgent Need">Urgent Need</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', marginBottom: 4 }}>
                    Severity
                  </label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: 600 }}
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', marginBottom: 4 }}>
                    Icon
                  </label>
                  <select
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: 600 }}
                  >
                    <option value="Car">Car (Vehicle)</option>
                    <option value="ShieldAlert">ShieldAlert (Violation/Security)</option>
                    <option value="Bell">Bell (Alarm)</option>
                    <option value="Sparkles">Sparkles (Lights)</option>
                    <option value="Truck">Truck (Towing/Heavy)</option>
                    <option value="AlertTriangle">AlertTriangle (Warning)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', marginBottom: 4 }}>
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value, 10) || 1 })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.85rem', fontWeight: 600 }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <input
                  type="checkbox"
                  id="activeCheck"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  style={{ width: 16, height: 16, accentColor: '#0B3C95', cursor: 'pointer' }}
                />
                <label htmlFor="activeCheck" style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A', cursor: 'pointer' }}>
                  Enable this reason for public QR scanner pings
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  <Save size={15} />
                  <span>{editingReason ? 'Update Reason' : 'Add Reason'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
