import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  PackageCheck,
  ShoppingCart,
  Truck,
  QrCode,
  Printer,
  CheckCircle2,
  Clock,
  ArrowRight,
  Download,
  ExternalLink,
  Search,
  Receipt,
  CreditCard,
  AlertCircle,
  MapPin,
  ShieldCheck,
  Check,
  X,
  Plus,
  Copy,
  TrendingUp,
  Box,
  FileText,
  BadgeCheck,
  Store,
  ShoppingBag,
  Users,
  Upload,
  Sparkles,
  ChevronDown,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { API_ENDPOINTS } from '../config/api';
import QrCodeModal from './QrCodeModal';
import WebsiteOrdersControlCard from './WebsiteOrdersControlCard';

// ─── UNIFIED STICKER SPECIFICATION (Single Project Standard) ───────────────────
const UNIFIED_STICKER = {
  id: 'carfrnd_smart_qr',
  name: 'CarFrnd Smart Vehicle QR Sticker',
  category: 'Universal Smart Vehicle Tag',
  description: 'Single unified tamper-evident, all-weather UV laminated smart vehicle QR code sticker for all automotive segments.',
  unitPrice: 25
};

// Outlets & Partner Orders are loaded dynamically from PostgreSQL (/api/businesses, /api/role-orders)

// ─── INITIAL ORDERS ───────────────────────────────────────────────────────────
const INITIAL_ORDERS = [
  {
    id: 'CF-ORD-2026-8941',
    outletId: 'VN-001',
    outletName: 'Quick Lube Service Centre',
    outletType: 'vendor',
    city: 'Pune',
    state: 'Maharashtra',
    zone: 'East Pune',
    raisedByRole: 'zone_rep',
    raisedById: 'ZR001',
    raisedByName: 'Amit Patil (Zone Rep)',
    specId: 'carfrnd_smart_qr',
    specName: 'CarFrnd Smart Vehicle QR Sticker',
    quantity: 500,
    unitPrice: 25,
    subtotal: 12500,
    taxGst: 2250,
    totalAmount: 14750,
    paymentStatus: 'paid',
    paymentMode: 'UPI (Google Pay)',
    paymentUtr: 'UPI/20260922/88492019',
    paymentDate: '2026-09-22 10:30 AM',
    status: 'delivered',
    serialStart: 'CF-QR-100501',
    serialEnd: 'CF-QR-101000',
    batchCode: 'CF-BATCH-PUN-088',
    courierPartner: 'Blue Dart Express',
    trackingAwb: 'BLUEDART-882390145',
    trackingUrl: 'https://www.bluedart.com',
    dispatchedDate: '2026-09-24 09:00 AM',
    deliveredDate: '2026-09-25 03:45 PM',
    receivedBy: 'Ganesh Kadam (Manager)',
    orderDate: '2026-09-22 10:30 AM',
    deliveryAddress: 'Shop 12, Magarpatta Road, Hadapsar, East Pune - 411028',
    contactPerson: 'Ganesh Kadam',
    contactPhone: '+91 94321 09876',
    timeline: [
      { step: 'Order Placed & Payment Done', time: '2026-09-22 10:30 AM', note: 'Order submitted by Zone Rep Amit Patil. UPI UTR: UPI/20260922/88492019', completed: true },
      { step: 'Payment Verified by Finance', time: '2026-09-22 02:15 PM', note: 'Finance team verified payment of ₹14,750. Commercial invoice issued.', completed: true },
      { step: 'QR Generation & Printing', time: '2026-09-23 11:00 AM', note: '500 encrypted QR tags generated in Batch CF-BATCH-PUN-088. High-res UV print completed.', completed: true },
      { step: 'Quality Inspection & Packaging', time: '2026-09-23 04:30 PM', note: '100% optical scan pass. Packed in tamper-proof security carton Box #SB-9921.', completed: true },
      { step: 'Dispatched via Blue Dart', time: '2026-09-24 09:00 AM', note: 'Handed to Blue Dart courier. AWB: BLUEDART-882390145.', completed: true },
      { step: 'Delivered & Activated', time: '2026-09-25 03:45 PM', note: 'Package delivered and received by Ganesh Kadam. 500 stickers active in fleet registry.', completed: true }
    ]
  },
  {
    id: 'CF-ORD-2026-8942',
    outletId: 'DL-001',
    outletName: 'AutoKing Motors Pvt Ltd',
    outletType: 'dealer',
    city: 'Chennai',
    state: 'Tamil Nadu',
    zone: 'North Chennai',
    raisedByRole: 'state_rep',
    raisedById: 'SR001',
    raisedByName: 'Rajesh Kumar (State Rep)',
    specId: 'carfrnd_smart_qr',
    specName: 'CarFrnd Smart Vehicle QR Sticker',
    quantity: 2500,
    unitPrice: 35,
    subtotal: 87500,
    taxGst: 15750,
    totalAmount: 103250,
    paymentStatus: 'paid',
    paymentMode: 'Bank NEFT/RTGS',
    paymentUtr: 'HDFCR520260923001894',
    paymentDate: '2026-09-24 11:00 AM',
    status: 'dispatched',
    serialStart: 'CF-QR-101001',
    serialEnd: 'CF-QR-103500',
    batchCode: 'CF-BATCH-CHN-089',
    courierPartner: 'Delhivery Surface Express',
    trackingAwb: 'DLHVY-992019481',
    trackingUrl: 'https://www.delhivery.com',
    dispatchedDate: '2026-09-27 11:30 AM',
    deliveredDate: null,
    receivedBy: null,
    orderDate: '2026-09-24 11:00 AM',
    deliveryAddress: 'Plot 42, Anna Salai, Guindy Industrial Estate, Chennai - 600032',
    contactPerson: 'K. Ramesh',
    contactPhone: '+91 93210 98765',
    timeline: [
      { step: 'Order Placed & Payment Done', time: '2026-09-24 11:00 AM', note: 'Order placed by State Rep Rajesh Kumar. NEFT UTR HDFCR520260923001894 submitted.', completed: true },
      { step: 'Payment Verified by Finance', time: '2026-09-24 03:00 PM', note: 'Payment of ₹1,03,250 verified and cleared in CarFrnd current account.', completed: true },
      { step: 'QR Generation & Printing', time: '2026-09-25 10:00 AM', note: '2,500 stickers printed with serialized holographic security film.', completed: true },
      { step: 'Quality Inspection & Packaging', time: '2026-09-26 02:00 PM', note: 'Packaged in 5 security carton boxes (500 units each). Barcoded seals applied.', completed: true },
      { step: 'Dispatched via Delhivery', time: '2026-09-27 11:30 AM', note: 'Consignment in transit from Bengaluru Master Hub to Chennai Guindy Hub.', completed: true },
      { step: 'Out for Delivery / Expected', time: 'Expected 2026-09-29', note: 'Scheduled for direct delivery at AutoKing Dealership premises.', completed: false }
    ]
  },
  {
    id: 'CF-ORD-2026-8943',
    outletId: 'DL-002',
    outletName: 'Apex Hyundai Dealership',
    outletType: 'dealer',
    city: 'Bengaluru',
    state: 'Karnataka',
    zone: 'East Bengaluru',
    raisedByRole: 'state_rep',
    raisedById: 'SR001',
    raisedByName: 'Rajesh Kumar (State Rep)',
    specId: 'carfrnd_smart_qr',
    specName: 'CarFrnd Smart Vehicle QR Sticker',
    quantity: 1000,
    unitPrice: 25,
    subtotal: 25000,
    taxGst: 4500,
    totalAmount: 29500,
    paymentStatus: 'paid',
    paymentMode: 'Company IMPS',
    paymentUtr: 'SBIN0091823901',
    paymentDate: '2026-09-26 04:15 PM',
    status: 'printing',
    serialStart: 'CF-QR-103501',
    serialEnd: 'CF-QR-104500',
    batchCode: 'CF-BATCH-BLR-090',
    courierPartner: 'DTDC Priority Air',
    trackingAwb: 'Allocating AWB...',
    trackingUrl: '',
    dispatchedDate: null,
    deliveredDate: null,
    receivedBy: null,
    orderDate: '2026-09-26 04:15 PM',
    deliveryAddress: '108 Outer Ring Road, Marathahalli, Bengaluru - 560037',
    contactPerson: 'Vinod Hegde',
    contactPhone: '+91 98450 11223',
    timeline: [
      { step: 'Order Placed & Payment Done', time: '2026-09-26 04:15 PM', note: 'Order raised by State Rep Rajesh Kumar for Apex Hyundai.', completed: true },
      { step: 'Payment Verified by Finance', time: '2026-09-27 10:00 AM', note: 'Payment verified. Dispatch authorization issued.', completed: true },
      { step: 'QR Generation & Printing', time: '2026-09-27 02:30 PM', note: '1,000 QR codes generated. High-speed thermal UV printing in progress (65%).', completed: true },
      { step: 'Packaging', time: 'Pending', note: 'Scheduled for packaging immediately after print drying.', completed: false },
      { step: 'Dispatch', time: 'Pending', note: 'DTDC courier booking reserved.', completed: false },
      { step: 'Delivered', time: 'Pending', note: 'Awaiting dispatch.', completed: false }
    ]
  },
  {
    id: 'CF-ORD-2026-8944',
    outletId: 'VN-002',
    outletName: 'SuperShine Detailing Studio',
    outletType: 'vendor',
    city: 'Bengaluru',
    state: 'Karnataka',
    zone: 'South Bengaluru',
    raisedByRole: 'zone_rep',
    raisedById: 'ZR002',
    raisedByName: 'Suresh Gowda (Zone Rep)',
    specId: 'carfrnd_smart_qr',
    specName: 'CarFrnd Smart Vehicle QR Sticker',
    quantity: 500,
    unitPrice: 25,
    subtotal: 12500,
    taxGst: 2250,
    totalAmount: 14750,
    paymentStatus: 'pending_verification',
    paymentMode: 'UPI (PhonePe)',
    paymentUtr: 'UPI/20260928/7749102',
    paymentDate: '2026-09-28 09:30 AM',
    status: 'payment_confirmed',
    serialStart: 'CF-QR-104501',
    serialEnd: 'CF-QR-105000',
    batchCode: 'CF-BATCH-BLR-091',
    courierPartner: 'TBD',
    trackingAwb: 'Pending Verification',
    trackingUrl: '',
    dispatchedDate: null,
    deliveredDate: null,
    receivedBy: null,
    orderDate: '2026-09-28 09:30 AM',
    deliveryAddress: '80 Feet Road, 4th Block, Koramangala, Bengaluru - 560034',
    contactPerson: 'Praveen Kumar',
    contactPhone: '+91 99000 66778',
    timeline: [
      { step: 'Order Placed & Payment Done', time: '2026-09-28 09:30 AM', note: 'Order placed by Zone Rep Suresh Gowda. PhonePe screenshot attached with UTR UPI/20260928/7749102.', completed: true },
      { step: 'Payment Verification', time: 'Pending Finance Check', note: 'Finance team review in progress. Awaiting final transaction reconciliation.', completed: false },
      { step: 'QR Generation & Printing', time: 'Pending', note: 'Allocated serial range CF-QR-104501 to CF-QR-105000.', completed: false },
      { step: 'Packaging', time: 'Pending', note: '', completed: false },
      { step: 'Dispatch', time: 'Pending', note: '', completed: false },
      { step: 'Delivered', time: 'Pending', note: '', completed: false }
    ]
  },
  {
    id: 'CF-ORD-2026-8945',
    outletId: 'DL-004',
    outletName: 'Metro Wheels Kia',
    outletType: 'dealer',
    city: 'Pune',
    state: 'Maharashtra',
    zone: 'West Pune',
    raisedByRole: 'state_rep',
    raisedById: 'SR002',
    raisedByName: 'Priya Sharma (State Rep)',
    specId: 'carfrnd_smart_qr',
    specName: 'CarFrnd Smart Vehicle QR Sticker',
    quantity: 2000,
    unitPrice: 35,
    subtotal: 70000,
    taxGst: 12600,
    totalAmount: 82600,
    paymentStatus: 'paid',
    paymentMode: 'Bank RTGS',
    paymentUtr: 'ICICR520260920008819',
    paymentDate: '2026-09-20 11:00 AM',
    status: 'delivered',
    serialStart: 'CF-QR-105001',
    serialEnd: 'CF-QR-107000',
    batchCode: 'CF-BATCH-PUN-087',
    courierPartner: 'DTDC Express',
    trackingAwb: 'DTDC-77192049',
    trackingUrl: 'https://www.dtdc.in',
    dispatchedDate: '2026-09-21 04:00 PM',
    deliveredDate: '2026-09-23 01:20 PM',
    receivedBy: 'Sachin Deshmukh (GM Sales)',
    orderDate: '2026-09-20 11:00 AM',
    deliveryAddress: 'Baner Road, near Pan Card Club, Pune - 411045',
    contactPerson: 'Sachin Deshmukh',
    contactPhone: '+91 97640 55667',
    timeline: [
      { step: 'Order Placed & Payment Done', time: '2026-09-20 11:00 AM', note: 'Order placed by State Rep Priya Sharma with RTGS proof.', completed: true },
      { step: 'Payment Verified by Finance', time: '2026-09-20 02:00 PM', note: 'Payment verified and confirmed by CarFrnd accounts.', completed: true },
      { step: 'QR Generation & Printing', time: '2026-09-21 10:00 AM', note: '2,000 tags generated and printed in Batch CF-BATCH-PUN-087.', completed: true },
      { step: 'Quality Inspection & Packaging', time: '2026-09-21 01:00 PM', note: 'Double quality check passed. Barcode box stickers assigned.', completed: true },
      { step: 'Dispatched via DTDC', time: '2026-09-21 04:00 PM', note: 'Picked up by DTDC courier. AWB: DTDC-77192049.', completed: true },
      { step: 'Delivered & Activated', time: '2026-09-23 01:20 PM', note: 'Received by Sachin Deshmukh. Stickers distributed to Kia showroom delivery bays.', completed: true }
    ]
  },
  {
    id: 'CF-ORD-2026-8946',
    outletId: 'DL-003',
    outletName: 'StarCity Honda Outlet',
    outletType: 'dealer',
    city: 'Mumbai',
    state: 'Maharashtra',
    zone: 'Western Suburbs',
    raisedByRole: 'state_rep',
    raisedById: 'SR002',
    raisedByName: 'Priya Sharma (State Rep)',
    specId: 'carfrnd_smart_qr',
    specName: 'CarFrnd Smart Vehicle QR Sticker',
    quantity: 1500,
    unitPrice: 25,
    subtotal: 37500,
    taxGst: 6750,
    totalAmount: 44250,
    paymentStatus: 'paid',
    paymentMode: 'Company IMPS',
    paymentUtr: 'HDFCR520260926002910',
    paymentDate: '2026-09-26 10:00 AM',
    status: 'dispatched',
    serialStart: 'CF-QR-107001',
    serialEnd: 'CF-QR-108500',
    batchCode: 'CF-BATCH-MUM-092',
    courierPartner: 'Blue Dart Express',
    trackingAwb: 'BLUEDART-991823019',
    trackingUrl: 'https://www.bluedart.com',
    dispatchedDate: '2026-09-27 05:00 PM',
    deliveredDate: null,
    receivedBy: null,
    orderDate: '2026-09-26 10:00 AM',
    deliveryAddress: 'Showroom 3, Western Express Highway, Andheri East, Mumbai - 400069',
    contactPerson: 'Sameer Joshi',
    contactPhone: '+91 98200 44556',
    timeline: [
      { step: 'Order Placed & Payment Done', time: '2026-09-26 10:00 AM', note: 'Order placed by State Rep Priya Sharma.', completed: true },
      { step: 'Payment Verified by Finance', time: '2026-09-26 01:30 PM', note: 'Payment verified.', completed: true },
      { step: 'QR Generation & Printing', time: '2026-09-27 11:00 AM', note: '1,500 stickers printed with anti-UV varnish.', completed: true },
      { step: 'Packaging', time: '2026-09-27 03:00 PM', note: 'Packaged in 3 secure distribution packs.', completed: true },
      { step: 'Dispatched via Blue Dart', time: '2026-09-27 05:00 PM', note: 'Dispatched. Package currently in transit at Mumbai Central Sorting Centre.', completed: true },
      { step: 'Out for Delivery / Expected', time: 'Expected 2026-09-29', note: 'Delivery agent will contact Sameer Joshi.', completed: false }
    ]
  }
];

// ─── STATUS CONFIGURATION ─────────────────────────────────────────────────────
const ORDER_STATUS_CONFIG = {
  payment_confirmed: {
    label: 'Payment Done (Verification)',
    color: '#D97706',
    bg: '#FEF3C7',
    border: '#FCD34D',
    icon: Clock
  },
  printing: {
    label: 'QR Printing & Generation',
    color: '#2563EB',
    bg: '#EFF6FF',
    border: '#BFDBFE',
    icon: Printer
  },
  dispatched: {
    label: 'Dispatched / In-Transit',
    color: '#7C3AED',
    bg: '#F5F3FF',
    border: '#DDD6FE',
    icon: Truck
  },
  delivered: {
    label: 'Delivered & Activated',
    color: '#059669',
    bg: '#ECFDF5',
    border: '#A7F3D0',
    icon: CheckCircle2
  }
};

export default function OrdersTab({ initialTab = 'orders' }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Helper to map route pathname to active tab
  const getTabFromPath = (path) => {
    if (path === '/orders/new') return 'new-order';
    if (path === '/orders/analytics') return 'analytics';
    if (path === '/orders/batches') return 'batches';
    if (path === '/orders/website' || path === '/orders/customer') return 'customer_orders';
    return 'orders';
  };

  // Navigation tab state synced with URL pathname
  const [activeTab, setActiveTab] = useState(() => getTabFromPath(location.pathname) || initialTab);

  // Sync state whenever URL pathname or initialTab changes
  useEffect(() => {
    const tabFromPath = getTabFromPath(location.pathname);
    setActiveTab(tabFromPath);
  }, [location.pathname, initialTab]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (tabId === 'orders') navigate('/orders');
    else if (tabId === 'customer_orders') navigate('/orders/website');
    else if (tabId === 'new-order') navigate('/orders/new');
    else if (tabId === 'analytics') navigate('/orders/analytics');
    else if (tabId === 'batches') navigate('/orders/batches');
  };

  // Customer Website Orders State (Razorpay) & DB Partner Outlets/Orders
  const [customerOrders, setCustomerOrders] = useState([]);
  const [loadingCustomerOrders, setLoadingCustomerOrders] = useState(false);
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [customerPaymentFilter, setCustomerPaymentFilter] = useState('ALL');
  const [copiedPayId, setCopiedPayId] = useState(null);
  const [editingTrackingOrderId, setEditingTrackingOrderId] = useState(null);
  const [trackingDraft, setTrackingDraft] = useState('');
  const [previewQrState, setPreviewQrState] = useState(null);
  const openQrPreview = (stickerId, stickerIds = null, orderContext = null) => {
    setPreviewQrState({ stickerId, stickerIds, orderContext });
  };
  const [approvedOutlets, setApprovedOutlets] = useState([]);

  const fetchCustomerOrders = useCallback(async () => {
    try {
      setLoadingCustomerOrders(true);
      const [custRes, roleRes, bizRes] = await Promise.all([
        fetch(API_ENDPOINTS.customerOrders),
        fetch(API_ENDPOINTS.roleOrders).catch(() => null),
        fetch(API_ENDPOINTS.businesses).catch(() => null),
      ]);
      const data = await custRes.json().catch(() => ({}));
      if (custRes.ok && Array.isArray(data.orders)) {
        setCustomerOrders(data.orders);
      }
      if (roleRes?.ok) {
        const rData = await roleRes.json().catch(() => ({}));
        if (Array.isArray(rData.orders)) {
          setOrders(
            rData.orders.map((r) => ({
              dbId: r.id,
              id: r.order_code || `RO-${r.id}`,
              outletId: r.outlet_id || '',
              outletName: r.outlet_name || 'Partner Outlet',
              outletType: r.outlet_type || 'dealer',
              city: r.city || '',
              state: r.state || '',
              zone: r.zone || '',
              raisedByRole: r.role_type || 'admin',
              raisedByName: r.created_by || 'Super Admin',
              specId: 'carfrnd_smart_qr',
              specName: 'CarFrnd Smart Vehicle QR Sticker',
              quantity: Number(r.quantity || 0),
              unitPrice: Number(r.unit_price || 25),
              subtotal: Number(r.quantity || 0) * Number(r.unit_price || 25),
              taxGst: Math.max(0, Number(r.total_amount || 0) - Number(r.quantity || 0) * Number(r.unit_price || 25)),
              totalAmount: Number(r.total_amount || 0),
              paymentStatus: String(r.payment_status || 'Paid').toLowerCase(),
              paymentMode: r.payment_method || 'Online / UPI',
              status:
                r.order_status === 'Delivered'
                  ? 'delivered'
                  : r.order_status === 'Dispatched'
                    ? 'dispatched'
                    : r.order_status === 'Printing'
                      ? 'printing'
                      : 'payment_confirmed',
              serialStart: r.order_code || '',
              serialEnd: '',
              batchCode: r.order_code || '',
              courierPartner: 'Standard Dispatch',
              trackingAwb: 'Pending',
              orderDate: r.created_at ? new Date(r.created_at).toLocaleString('en-IN') : '',
              timeline: [],
            }))
          );
        }
      }
      if (bizRes?.ok) {
        const bData = await bizRes.json().catch(() => ({}));
        if (Array.isArray(bData.businesses)) {
          setApprovedOutlets(
            bData.businesses.map((b) => ({
              id: b.business_code || String(b.id),
              name: b.display_name || b.legal_name,
              outletType: (b.partner_category || '').toLowerCase().includes('dealer') ? 'dealer' : 'vendor',
              category: b.partner_category || 'Partner',
              brand: b.channel_type || 'Verified Partner',
              state: b.state || '',
              city: b.city || '',
              zone: b.zone || '',
              address: b.city ? `${b.city}, ${b.state || 'India'}` : 'India',
              contactPerson: b.owner_name || b.display_name || 'Manager',
              phone: b.owner_phone || '',
              email: b.owner_email || '',
              status: b.status || 'active',
            }))
          );
        }
      }
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    } finally {
      setLoadingCustomerOrders(false);
    }
  }, []);

  useEffect(() => {
    fetchCustomerOrders();
  }, [fetchCustomerOrders]);

  // Active role simulation
  const [simulatedRole, setSimulatedRole] = useState('super_admin');
  const [simulatedRep, setSimulatedRep] = useState({
    id: 'SR001',
    name: 'Rajesh Kumar',
    role: 'state_rep',
    state: 'Karnataka'
  });

  // Orders list state (loaded dynamically — zero hardcoded test rows)
  const [orders, setOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [outletFilter, setOutletFilter] = useState('ALL');
  const [stateFilter, setStateFilter] = useState('ALL');

  // Modals state
  const [trackingModalOrder, setTrackingModalOrder] = useState(null);
  const [invoiceModalOrder, setInvoiceModalOrder] = useState(null);
  const [updateStatusModalOrder, setUpdateStatusModalOrder] = useState(null);
  const [successOrderData, setSuccessOrderData] = useState(null);

  // Status Update Modal Inputs (replaces native browser prompts with centered inputs)
  const [statusCourierPartner, setStatusCourierPartner] = useState('Blue Dart Express');
  const [statusTrackingAwb, setStatusTrackingAwb] = useState('');
  const [statusReceiverName, setStatusReceiverName] = useState('');
  const [statusModalError, setStatusModalError] = useState('');

  // Keep modal inputs in sync whenever an order is opened for stage update
  useEffect(() => {
    if (updateStatusModalOrder) {
      setStatusCourierPartner(
        updateStatusModalOrder.courierPartner && updateStatusModalOrder.courierPartner !== 'Allocating Courier...' 
          ? updateStatusModalOrder.courierPartner 
          : 'Blue Dart Express'
      );
      setStatusTrackingAwb(
        updateStatusModalOrder.trackingAwb && updateStatusModalOrder.trackingAwb !== 'AWB Pending Dispatch' 
          ? updateStatusModalOrder.trackingAwb 
          : `BLUEDART-${Math.floor(100000000 + Math.random() * 900000000)}`
      );
      setStatusReceiverName(updateStatusModalOrder.contactPerson || '');
      setStatusModalError('');
    }
  }, [updateStatusModalOrder]);

  // Toast message
  const [toastMessage, setToastMessage] = useState(null);
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // ─── NEW ORDER FORM STATE ──────────────────────────────────────────────────
  const [orderForm, setOrderForm] = useState({
    outletType: 'vendor',
    selectedOutletId: '',
    specId: 'carfrnd_smart_qr',
    quantity: 500,
    customQuantity: '',
    deliveryAddress: '',
    city: '',
    state: '',
    pincode: '',
    contactPerson: '',
    contactPhone: '',
    paymentMode: 'UPI (GPay / PhonePe / Paytm / BHIM)',
    paymentUtr: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentConfirmedCheck: false,
    uploadedSlipName: ''
  });

  // Handle Outlet Selection
  const handleSelectOutlet = (outletId) => {
    const outlet = approvedOutlets.find(o => o.id === outletId);
    if (!outlet) return;

    setOrderForm(prev => ({
      ...prev,
      selectedOutletId: outletId,
      outletType: outlet.outletType,
      deliveryAddress: outlet.address,
      city: outlet.city,
      state: outlet.state,
      pincode: outlet.address.match(/\d{6}/)?.[0] || '560001',
      contactPerson: outlet.contactPerson,
      contactPhone: outlet.phone
    }));
  };

  // Switch Simulated Role
  const handleRoleChange = (roleKey) => {
    setSimulatedRole(roleKey);
    if (roleKey === 'state_rep_rajesh') {
      setSimulatedRep({ id: 'SR001', name: 'Rajesh Kumar', role: 'state_rep', state: 'Karnataka' });
    } else if (roleKey === 'state_rep_priya') {
      setSimulatedRep({ id: 'SR002', name: 'Priya Sharma', role: 'state_rep', state: 'Maharashtra' });
    } else if (roleKey === 'zone_rep_amit') {
      setSimulatedRep({ id: 'ZR001', name: 'Amit Patil', role: 'zone_rep', state: 'Maharashtra', zone: 'East Pune' });
    } else if (roleKey === 'zone_rep_suresh') {
      setSimulatedRep({ id: 'ZR002', name: 'Suresh Gowda', role: 'zone_rep', state: 'Karnataka', zone: 'South Bengaluru' });
    } else {
      setSimulatedRep(null);
    }
  };

  // Filtered Approved Outlets for Order Form
  const availableOutletsForOrder = useMemo(() => {
    return approvedOutlets.filter(outlet => {
      if (simulatedRole.startsWith('zone_rep')) {
        if (outlet.outletType !== 'vendor') return false;
        if (simulatedRep?.zone && outlet.zone !== simulatedRep.zone) return false;
        return true;
      }
      if (simulatedRole.startsWith('state_rep')) {
        if (simulatedRep?.state && outlet.state !== simulatedRep.state) return false;
        return true;
      }
      return true;
    });
  }, [simulatedRole, simulatedRep]);

  // Fixed unit price & GST configured globally from Settings module (strictly non-editable here)
  const [fixedSystemPrice, setFixedSystemPrice] = useState(() => {
    const saved = localStorage.getItem('sticker_price') || localStorage.getItem('carfrnd_sticker_price');
    return saved && !isNaN(parseFloat(saved)) ? parseFloat(saved) : (UNIFIED_STICKER.unitPrice || 25);
  });
  const [systemGstRate, setSystemGstRate] = useState(() => {
    const saved = localStorage.getItem('carfrnd_gst_rate');
    const enabled = localStorage.getItem('carfrnd_gst_enabled') !== 'false';
    return enabled && saved && !isNaN(parseFloat(saved)) ? parseFloat(saved) : (enabled ? 18 : 0);
  });

  // Automatically update whenever admin saves changes in Settings
  useEffect(() => {
    const syncPrice = () => {
      const saved = localStorage.getItem('sticker_price') || localStorage.getItem('carfrnd_sticker_price');
      if (saved && !isNaN(parseFloat(saved))) {
        setFixedSystemPrice(parseFloat(saved));
      }
      const savedGst = localStorage.getItem('carfrnd_gst_rate');
      const enabled = localStorage.getItem('carfrnd_gst_enabled') !== 'false';
      if (!enabled) {
        setSystemGstRate(0);
      } else if (savedGst && !isNaN(parseFloat(savedGst))) {
        setSystemGstRate(parseFloat(savedGst));
      }
    };

    fetch(API_ENDPOINTS.pricingSettings)
      .then(r => r.json())
      .then(d => {
        if (d) {
          if (d.base_price) setFixedSystemPrice(parseFloat(d.base_price));
          if (d.gst_enabled === false) {
            setSystemGstRate(0);
          } else if (d.gst_rate !== undefined) {
            setSystemGstRate(parseFloat(d.gst_rate));
          }
        }
      })
      .catch(() => {});

    window.addEventListener('storage', syncPrice);
    return () => window.removeEventListener('storage', syncPrice);
  }, []);

  // Pricing calculations
  const selectedSpec = useMemo(() => {
    const rate = Number(fixedSystemPrice) > 0 ? Number(fixedSystemPrice) : (UNIFIED_STICKER.unitPrice || 25);
    return {
      ...UNIFIED_STICKER,
      unitPrice: rate
    };
  }, [fixedSystemPrice]);

  const effectiveQuantity = useMemo(() => {
    if (orderForm.customQuantity && !isNaN(parseInt(orderForm.customQuantity, 10))) {
      return parseInt(orderForm.customQuantity, 10);
    }
    return orderForm.quantity || 500;
  }, [orderForm.quantity, orderForm.customQuantity]);

  const pricing = useMemo(() => {
    const subtotal = effectiveQuantity * selectedSpec.unitPrice;
    const gstPct = Number(systemGstRate) >= 0 ? Number(systemGstRate) : 0;
    const gst = Math.round((subtotal * gstPct) / 100);
    const packagingShipping = 0;
    const total = subtotal + gst + packagingShipping;
    return { unitRate: selectedSpec.unitPrice, subtotal, gstRate: gstPct, gst, packagingShipping, total };
  }, [effectiveQuantity, selectedSpec, systemGstRate]);

  // Submit New Order
  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    if (!orderForm.selectedOutletId) {
      alert('Please select an approved Vendor or Dealer for this order.');
      return;
    }
    if (!orderForm.paymentUtr || !orderForm.paymentUtr.trim()) {
      alert('Please enter the Payment Reference / UTR Number after completing payment.');
      return;
    }
    if (!orderForm.paymentConfirmedCheck) {
      alert('Please confirm that the payment has been completed and verified.');
      return;
    }

    const outlet = approvedOutlets.find(o => o.id === orderForm.selectedOutletId);
    if (!outlet) return;
    const newOrderId = `CF-ORD-${Date.now().toString().slice(-6)}`;
    const randomStart = Math.floor(109000 + Math.random() * 80000);
    const serialStart = `CF-QR-${randomStart}`;
    const serialEnd = `CF-QR-${randomStart + effectiveQuantity - 1}`;
    const batchCode = `CF-BATCH-${(outlet?.city || 'HQ').substring(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const raisedByName = simulatedRep 
      ? `${simulatedRep.name} (${simulatedRep.role === 'state_rep' ? 'State Rep' : 'Zone Rep'})`
      : (user?.name ? `${user.name} (Admin)` : 'Super Admin Team');

    const newOrderRecord = {
      id: newOrderId,
      outletId: outlet.id,
      outletName: outlet.name,
      outletType: outlet.outletType,
      city: outlet.city,
      state: outlet.state,
      zone: outlet.zone || '',
      raisedByRole: simulatedRep?.role || 'admin',
      raisedById: simulatedRep?.id || 'SA-01',
      raisedByName: raisedByName,
      specId: selectedSpec.id,
      specName: selectedSpec.name,
      quantity: effectiveQuantity,
      unitPrice: selectedSpec.unitPrice,
      subtotal: pricing.subtotal,
      taxGst: pricing.gst,
      totalAmount: pricing.total,
      paymentStatus: 'paid',
      paymentMode: orderForm.paymentMode,
      paymentUtr: orderForm.paymentUtr.trim(),
      paymentDate: `${orderForm.paymentDate} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      status: 'payment_confirmed',
      serialStart,
      serialEnd,
      batchCode,
      courierPartner: 'Allocating Courier...',
      trackingAwb: 'AWB Pending Dispatch',
      trackingUrl: '',
      dispatchedDate: null,
      deliveredDate: null,
      receivedBy: null,
      orderDate: new Date().toLocaleString(),
      deliveryAddress: orderForm.deliveryAddress || outlet.address,
      contactPerson: orderForm.contactPerson || outlet.contactPerson,
      contactPhone: orderForm.contactPhone || outlet.phone,
      timeline: [
        {
          step: 'Order Placed & Payment Done',
          time: new Date().toLocaleString(),
          note: `Order placed by ${raisedByName}. Payment UTR: ${orderForm.paymentUtr.trim()}. Amount: ₹${pricing.total.toLocaleString()}`,
          completed: true
        },
        {
          step: 'Payment Verification by Finance',
          time: 'Under Review',
          note: 'Transaction flagged for auto-reconciliation. Stickers allocated in batch.',
          completed: false
        },
        {
          step: 'QR Generation & Printing',
          time: 'Queued',
          note: `Allocated Serial Range: ${serialStart} to ${serialEnd} (${effectiveQuantity} stickers).`,
          completed: false
        },
        {
          step: 'Quality Inspection & Packaging',
          time: 'Pending',
          note: 'Tamper-proof waterproof box with security seal.',
          completed: false
        },
        {
          step: 'Dispatched via Courier',
          time: 'Pending',
          note: 'Dispatch label generated after packaging.',
          completed: false
        },
        {
          step: 'Delivered & Activated',
          time: 'Pending',
          note: 'Will auto-activate in fleet database upon delivery receipt.',
          completed: false
        }
      ]
    };

    let persistedDbId = null;
    try {
      const saveRes = await fetch(API_ENDPOINTS.roleOrders, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_code: newOrderId,
          role_type: simulatedRep?.role || 'admin',
          outlet_id: outlet.id,
          outlet_name: outlet.name,
          outlet_type: outlet.outletType,
          state: outlet.state,
          city: outlet.city,
          zone: outlet.zone || '',
          quantity: effectiveQuantity,
          unit_price: selectedSpec.unitPrice,
          total_amount: pricing.total,
          payment_method: orderForm.paymentMode,
          payment_status: 'Paid',
          order_status: 'Pending Print',
          notes: `UTR: ${orderForm.paymentUtr.trim()}`,
          created_by: raisedByName,
        }),
      });
      const saveJson = await saveRes.json().catch(() => ({}));
      persistedDbId = saveJson?.order?.id || null;
    } catch {}

    setOrders([{ ...newOrderRecord, dbId: persistedDbId }, ...orders]);
    setSuccessOrderData(newOrderRecord);

    setOrderForm({
      outletType: 'vendor',
      selectedOutletId: '',
      specId: 'carfrnd_smart_qr',
      quantity: 500,
      customQuantity: '',
      deliveryAddress: '',
      city: '',
      state: '',
      pincode: '',
      contactPerson: '',
      contactPhone: '',
      paymentMode: 'UPI (GPay / PhonePe / Paytm / BHIM)',
      paymentUtr: '',
      paymentDate: new Date().toISOString().split('T')[0],
      paymentConfirmedCheck: false,
      uploadedSlipName: ''
    });
  };

  // Advance Order Status (Admin action)
  const handleUpdateStatus = async (orderId, newStatus, courierData = {}) => {
    const target = orders.find((o) => o.id === orderId);
    if (target?.dbId) {
      const statusLabel =
        newStatus === 'delivered'
          ? 'Delivered'
          : newStatus === 'dispatched'
            ? 'Dispatched'
            : newStatus === 'printing'
              ? 'Printing'
              : 'Pending Print';
      await fetch(API_ENDPOINTS.roleOrderStatus(target.dbId), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_status: statusLabel }),
      }).catch(() => {});
    }
    setOrders(prev => prev.map(ord => {
      if (ord.id !== orderId) return ord;

      const nowStr = new Date().toLocaleString();
      let updatedTimeline = [...ord.timeline];

      if (newStatus === 'printing') {
        updatedTimeline = updatedTimeline.map(t => {
          if (t.step.includes('Payment Verification')) return { ...t, time: nowStr, completed: true, note: 'Payment verified and cleared.' };
          if (t.step.includes('QR Generation')) return { ...t, time: nowStr, completed: true, note: 'QR batch generated and sent to UV print queue.' };
          return t;
        });
      } else if (newStatus === 'dispatched') {
        const partner = courierData.partner || 'Blue Dart Express';
        const awb = courierData.awb || `BLUEDART-${Math.floor(100000000 + Math.random() * 900000000)}`;
        updatedTimeline = updatedTimeline.map(t => {
          if (t.step.includes('Packaging')) return { ...t, time: nowStr, completed: true, note: 'Tamper-proof seal applied.' };
          if (t.step.includes('Dispatched')) return { ...t, time: nowStr, completed: true, note: `Handed over to ${partner}. AWB: ${awb}.` };
          return t;
        });
        return {
          ...ord,
          status: newStatus,
          courierPartner: partner,
          trackingAwb: awb,
          trackingUrl: 'https://www.bluedart.com',
          dispatchedDate: nowStr,
          timeline: updatedTimeline
        };
      } else if (newStatus === 'delivered') {
        const recBy = courierData.receivedBy || `${ord.contactPerson} (Authorized Signatory)`;
        updatedTimeline = updatedTimeline.map(t => {
          if (t.step.includes('Delivered')) return { ...t, time: nowStr, completed: true, note: `Delivered and verified by ${recBy}. Stickers marked ACTIVE in CarFrnd Registry!` };
          return { ...t, completed: true };
        });
        return {
          ...ord,
          status: newStatus,
          deliveredDate: nowStr,
          receivedBy: recBy,
          timeline: updatedTimeline
        };
      }

      return {
        ...ord,
        status: newStatus,
        timeline: updatedTimeline
      };
    }));

    showToast(`Order ${orderId} updated to ${ORDER_STATUS_CONFIG[newStatus]?.label || newStatus}!`);
    setUpdateStatusModalOrder(null);
  };

  // Filtered Orders for the Table
  const filteredOrders = useMemo(() => {
    return orders.filter(ord => {
      if (simulatedRole.startsWith('state_rep')) {
        if (simulatedRep?.state && ord.state !== simulatedRep.state) return false;
      }
      if (simulatedRole.startsWith('zone_rep')) {
        if (simulatedRep?.zone && ord.zone !== simulatedRep.zone) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesId = ord.id.toLowerCase().includes(q);
        const matchesOutlet = ord.outletName.toLowerCase().includes(q);
        const matchesCity = ord.city.toLowerCase().includes(q);
        const matchesAwb = ord.trackingAwb?.toLowerCase().includes(q);
        const matchesUtr = ord.paymentUtr?.toLowerCase().includes(q);
        const matchesRep = ord.raisedByName.toLowerCase().includes(q);
        if (!matchesId && !matchesOutlet && !matchesCity && !matchesAwb && !matchesUtr && !matchesRep) {
          return false;
        }
      }

      if (statusFilter !== 'ALL' && ord.status !== statusFilter) return false;
      if (outletFilter !== 'ALL' && ord.outletType !== outletFilter) return false;
      if (stateFilter !== 'ALL' && ord.state !== stateFilter) return false;

      return true;
    });
  }, [orders, simulatedRole, simulatedRep, searchQuery, statusFilter, outletFilter, stateFilter]);

  // Business Metrics Calculations
  const businessMetrics = useMemo(() => {
    const totalOrdersCount = orders.length;
    const totalStickersOrdered = orders.reduce((sum, o) => sum + (o.quantity || 0), 0);
    
    const totalStickersGenerated = orders
      .filter(o => ['printing', 'dispatched', 'delivered'].includes(o.status))
      .reduce((sum, o) => sum + (o.quantity || 0), 0);

    const totalStickersDispatched = orders
      .filter(o => o.status === 'dispatched')
      .reduce((sum, o) => sum + (o.quantity || 0), 0);

    const totalStickersDelivered = orders
      .filter(o => o.status === 'delivered')
      .reduce((sum, o) => sum + (o.quantity || 0), 0);

    const totalOrderValue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const pendingOrdersCount = orders.filter(o => o.status === 'payment_confirmed').length;

    const fulfillmentRate = totalStickersOrdered > 0 
      ? Math.round((totalStickersDelivered / totalStickersOrdered) * 100) 
      : 0;

    return {
      totalOrdersCount,
      totalStickersOrdered,
      totalStickersGenerated,
      totalStickersDispatched,
      totalStickersDelivered,
      totalOrderValue,
      pendingOrdersCount,
      fulfillmentRate
    };
  }, [orders]);

  // Outlet-wise Demand & Delivery Breakdown
  const outletAnalytics = useMemo(() => {
    return approvedOutlets.map(outlet => {
      const outletOrders = orders.filter(o => o.outletId === outlet.id);
      const totalOrdered = outletOrders.reduce((sum, o) => sum + o.quantity, 0);
      const totalGenerated = outletOrders
        .filter(o => ['printing', 'dispatched', 'delivered'].includes(o.status))
        .reduce((sum, o) => sum + o.quantity, 0);
      const totalDelivered = outletOrders
        .filter(o => o.status === 'delivered')
        .reduce((sum, o) => sum + o.quantity, 0);
      const inTransit = outletOrders
        .filter(o => o.status === 'dispatched')
        .reduce((sum, o) => sum + o.quantity, 0);
      const totalSpend = outletOrders.reduce((sum, o) => sum + o.totalAmount, 0);
      const fulfillmentPct = totalOrdered > 0 ? Math.round((totalDelivered / totalOrdered) * 100) : 0;

      return {
        ...outlet,
        ordersCount: outletOrders.length,
        totalOrdered,
        totalGenerated,
        totalDelivered,
        inTransit,
        totalSpend,
        fulfillmentPct,
        latestOrder: outletOrders[0] || null
      };
    });
  }, [orders]);

  return (
    <div style={{ padding: '24px 32px', maxWidth: 1440, margin: '0 auto', fontFamily: 'inherit', color: '#0F172A' }}>
      
      {/* Toast Notification */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: 24,
          right: 28,
          zIndex: 9999,
          background: '#0F172A',
          color: '#FFF',
          padding: '12px 20px',
          borderRadius: 10,
          boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: '0.84rem',
          fontWeight: 600,
          borderLeft: '4px solid #10B981'
        }}>
          <CheckCircle2 size={18} color="#10B981" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ─── HEADER WITH CLEAN ALIGNMENT ───────────────────────────────────────── */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 24,
        paddingBottom: 20,
        borderBottom: '1px solid #E2E8F0'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #FFF0F6 0%, #FFE4E6 100%)',
            border: '1.5px solid #FFD6E8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FF2B85'
          }}>
            <PackageCheck size={24} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#0F172A' }}>
                QR Sticker Supply & Orders
              </h1>
              <span style={{
                background: '#ECFDF5',
                color: '#059669',
                border: '1px solid #A7F3D0',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 12
              }}>
                Live Tracking Active
              </span>
            </div>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.84rem', color: '#64748B', fontWeight: 500 }}>
              End-to-end QR procurement for approved Dealers & Vendors with full courier delivery tracking
            </p>
          </div>
        </div>

        {/* Right Actions: Role Simulator & CTA */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Role Simulator */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: '#F8FAFC',
            border: '1.5px solid #E2E8F0',
            padding: '7px 12px',
            borderRadius: 10,
            fontSize: '0.8rem'
          }}>
            <ShieldCheck size={16} color="#6366F1" />
            <span style={{ fontWeight: 600, color: '#475569' }}>Role:</span>
            <select
              value={simulatedRole}
              onChange={(e) => handleRoleChange(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                fontWeight: 700,
                color: '#0F172A',
                outline: 'none',
                cursor: 'pointer',
                fontSize: '0.82rem'
              }}
            >
              <option value="super_admin">Super Admin (Universal View)</option>
              <option value="state_rep_rajesh">State Rep: Rajesh Kumar (Karnataka)</option>
              <option value="state_rep_priya">State Rep: Priya Sharma (Maharashtra)</option>
              <option value="zone_rep_amit">Zone Rep: Amit Patil (East Pune)</option>
              <option value="zone_rep_suresh">Zone Rep: Suresh Gowda (South Bengaluru)</option>
            </select>
          </div>

          <button
            onClick={() => navigate('/print-tracking')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: '#FFFFFF',
              color: '#334155',
              border: '1.5px solid #CBD5E1',
              padding: '10px 16px',
              borderRadius: 10,
              fontSize: '0.86rem',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#FF2B85'; e.currentTarget.style.color = '#FF2B85'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#CBD5E1'; e.currentTarget.style.color = '#334155'; }}
          >
            <Printer size={16} color="#FF2B85" />
            Sticker Print Tracker
          </button>

          <button
            onClick={() => navigate('/orders/state-rep')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'linear-gradient(135deg, #FF2B85 0%, #D81B60 100%)',
              color: '#FFF',
              border: 'none',
              padding: '10px 18px',
              borderRadius: 10,
              fontSize: '0.86rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(255, 43, 133, 0.3)',
              transition: 'transform 0.15s ease'
            }}
          >
            <Plus size={16} strokeWidth={2.5} />
            Raise Sticker Order
          </button>
        </div>
      </div>

      {/* ─── ROLE NOTICE BANNER ──────────────────────────────────────────────── */}
      {simulatedRole !== 'super_admin' && simulatedRep && (
        <div style={{
          marginBottom: 24,
          background: simulatedRep.role === 'state_rep' ? '#FFF0F6' : '#EEF2FF',
          border: `1.5px solid ${simulatedRep.role === 'state_rep' ? '#FFD6E8' : '#C7D2FE'}`,
          borderRadius: 12,
          padding: '12px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {simulatedRep.role === 'state_rep' ? (
              <Users size={20} color="#FF2B85" />
            ) : (
              <MapPin size={20} color="#6366F1" />
            )}
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0F172A' }}>
                Simulating Role: {simulatedRep.name} ({simulatedRep.role === 'state_rep' ? 'State Representative' : 'Zone Representative'})
              </div>
              <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                {simulatedRep.role === 'state_rep'
                  ? `State: ${simulatedRep.state} • Authorized to raise orders for all approved Dealers & Vendors in ${simulatedRep.state}.`
                  : `Zone: ${simulatedRep.zone} (${simulatedRep.state}) • Authorized to raise orders for approved Vendors in ${simulatedRep.zone}.`
                }
              </div>
            </div>
          </div>
          <button
            onClick={() => handleRoleChange('super_admin')}
            style={{
              background: '#FFF',
              border: '1px solid #CBD5E1',
              padding: '6px 12px',
              borderRadius: 6,
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              color: '#334155'
            }}
          >
            Reset to Super Admin
          </button>
        </div>
      )}

      {/* ─── 5 BALANCED KPI METRIC CARDS ──────────────────────────────────────── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        gap: 16,
        marginBottom: 28
      }}>
        {/* Total Ordered */}
        <div style={{
          background: '#FFF',
          borderRadius: 14,
          padding: '18px 20px',
          border: '1.5px solid #E2E8F0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          minHeight: 110
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Total Ordered
            </span>
            <div style={{ background: '#FFF0F6', padding: 6, borderRadius: 8 }}>
              <ShoppingCart size={16} color="#FF2B85" />
            </div>
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.1 }}>
              {businessMetrics.totalStickersOrdered.toLocaleString()}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 4 }}>
              Across {businessMetrics.totalOrdersCount} purchase orders
            </div>
          </div>
        </div>

        {/* Generated & Printed */}
        <div style={{
          background: '#FFF',
          borderRadius: 14,
          padding: '18px 20px',
          border: '1.5px solid #E2E8F0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          minHeight: 110
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Generated & Printed
            </span>
            <div style={{ background: '#EFF6FF', padding: 6, borderRadius: 8 }}>
              <Printer size={16} color="#2563EB" />
            </div>
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#2563EB', lineHeight: 1.1 }}>
              {businessMetrics.totalStickersGenerated.toLocaleString()}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 4 }}>
              {Math.round((businessMetrics.totalStickersGenerated / (businessMetrics.totalStickersOrdered || 1)) * 100)}% production complete
            </div>
          </div>
        </div>

        {/* Dispatched */}
        <div style={{
          background: '#FFF',
          borderRadius: 14,
          padding: '18px 20px',
          border: '1.5px solid #E2E8F0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          minHeight: 110
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              In Transit
            </span>
            <div style={{ background: '#F5F3FF', padding: 6, borderRadius: 8 }}>
              <Truck size={16} color="#7C3AED" />
            </div>
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#7C3AED', lineHeight: 1.1 }}>
              {businessMetrics.totalStickersDispatched.toLocaleString()}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 4 }}>
              Active with courier partners
            </div>
          </div>
        </div>

        {/* Delivered & Active */}
        <div style={{
          background: '#FFF',
          borderRadius: 14,
          padding: '18px 20px',
          border: '1.5px solid #E2E8F0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          minHeight: 110
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Delivered & Active
            </span>
            <div style={{ background: '#ECFDF5', padding: 6, borderRadius: 8 }}>
              <CheckCircle2 size={16} color="#059669" />
            </div>
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#059669', lineHeight: 1.1 }}>
              {businessMetrics.totalStickersDelivered.toLocaleString()}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#059669', fontWeight: 700, marginTop: 4 }}>
              {businessMetrics.fulfillmentRate}% network fulfillment
            </div>
          </div>
        </div>

        {/* Invoiced Value */}
        <div style={{
          background: '#FFF',
          borderRadius: 14,
          padding: '18px 20px',
          border: '1.5px solid #E2E8F0',
          boxShadow: '0 2px 6px rgba(0,0,0,0.02)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          minHeight: 110
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Supply Value (Paid)
            </span>
            <div style={{ background: '#FEF3C7', padding: 6, borderRadius: 8 }}>
              <Receipt size={16} color="#D97706" />
            </div>
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.1 }}>
              ₹{businessMetrics.totalOrderValue.toLocaleString()}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 4 }}>
              100% verified payment
            </div>
          </div>
        </div>
      </div>

      {/* ─── TAB NAVIGATION BAR ──────────────────────────────────────────────── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        borderBottom: '2px solid #E2E8F0',
        marginBottom: 24
      }}>
        {[
          { id: 'orders', label: 'All Orders & Realtime Tracking', icon: Truck, count: filteredOrders.length },
          { id: 'customer_orders', label: 'Website Orders (Razorpay)', icon: ShoppingBag, count: customerOrders.length },
          { id: 'analytics', label: 'Business Perspective & Outlets Matrix', icon: TrendingUp }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 20px',
                border: 'none',
                background: 'transparent',
                color: isActive ? '#FF2B85' : '#64748B',
                fontWeight: isActive ? 700 : 600,
                fontSize: '0.88rem',
                cursor: 'pointer',
                borderBottom: isActive ? '3px solid #FF2B85' : '3px solid transparent',
                marginBottom: -2,
                transition: 'all 0.15s ease'
              }}
            >
              <Icon size={17} color={isActive ? '#FF2B85' : '#94A3B8'} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span style={{
                  background: isActive ? '#FFF0F6' : '#F1F5F9',
                  color: isActive ? '#FF2B85' : '#64748B',
                  padding: '2px 8px',
                  borderRadius: 12,
                  fontSize: '0.72rem',
                  fontWeight: 700
                }}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ─────────────────────────────────────────────────────────────────────── */}
      {/* TAB 1: ALL ORDERS & TRACKING TABLE                                      */}
      {/* ─────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'orders' && (
        <div>
          {/* Filter Bar with Perfect Spacing */}
          <div style={{
            background: '#FFF',
            borderRadius: 14,
            padding: '14px 18px',
            border: '1.5px solid #E2E8F0',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 14
          }}>
            {/* Search Box */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: '#F8FAFC',
              border: '1.5px solid #E2E8F0',
              padding: '8px 14px',
              borderRadius: 8,
              flex: '1 1 300px',
              maxWidth: 440
            }}>
              <Search size={16} color="#94A3B8" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Order ID, Outlet, AWB, UTR, or Rep..."
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  fontSize: '0.84rem',
                  color: '#0F172A',
                  width: '100%',
                  fontFamily: 'inherit'
                }}
              />
              {searchQuery && (
                <X size={15} color="#94A3B8" style={{ cursor: 'pointer' }} onClick={() => setSearchQuery('')} />
              )}
            </div>

            {/* Dropdown Filters */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}>
                <span style={{ color: '#64748B', fontWeight: 600 }}>Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1.5px solid #CBD5E1',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#0F172A',
                    background: '#FFF',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="ALL">All Statuses ({orders.length})</option>
                  <option value="payment_confirmed">Payment Done (Verification)</option>
                  <option value="printing">QR Printing & Generation</option>
                  <option value="dispatched">Dispatched / In-Transit</option>
                  <option value="delivered">Delivered & Activated</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}>
                <span style={{ color: '#64748B', fontWeight: 600 }}>Outlet:</span>
                <select
                  value={outletFilter}
                  onChange={(e) => setOutletFilter(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1.5px solid #CBD5E1',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#0F172A',
                    background: '#FFF',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="ALL">All Outlets</option>
                  <option value="dealer">Dealers Only</option>
                  <option value="vendor">Vendors Only</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}>
                <span style={{ color: '#64748B', fontWeight: 600 }}>State:</span>
                <select
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1.5px solid #CBD5E1',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#0F172A',
                    background: '#FFF',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="ALL">All States</option>
                  <option value="Maharashtra">Maharashtra</option>
                  <option value="Karnataka">Karnataka</option>
                  <option value="Tamil Nadu">Tamil Nadu</option>
                  <option value="Telangana">Telangana</option>
                </select>
              </div>
            </div>
          </div>

          {/* Orders Table with Clean Column Layout */}
          <div style={{
            background: '#FFF',
            borderRadius: 14,
            border: '1.5px solid #E2E8F0',
            boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
            overflow: 'hidden'
          }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '1.5px solid #E2E8F0', color: '#475569', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    <th style={{ padding: '14px 18px', fontWeight: 700, width: 150 }}>Order ID & Date</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700, minWidth: 220 }}>Outlet (Dealer/Vendor)</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700, width: 170 }}>Raised By</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700, width: 170 }}>Volume & Spec</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700, width: 180 }}>Payment Details</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700, width: 180 }}>Current Status</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700, minWidth: 170 }}>Logistics & AWB</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700, width: 140, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: '48px 24px', textAlign: 'center', color: '#94A3B8' }}>
                        <Box size={40} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
                        <div style={{ fontSize: '0.92rem', fontWeight: 600, color: '#475569' }}>No sticker orders match your filter criteria</div>
                        <div style={{ fontSize: '0.78rem', color: '#94A3B8', marginTop: 4 }}>Try clearing search or filters, or raise a new sticker order.</div>
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map(order => {
                      const statusCfg = ORDER_STATUS_CONFIG[order.status] || ORDER_STATUS_CONFIG.payment_confirmed;
                      const StatusIcon = statusCfg.icon;
                      const isDealer = order.outletType === 'dealer';

                      return (
                        <tr
                          key={order.id}
                          style={{
                            borderBottom: '1px solid #F1F5F9',
                            verticalAlign: 'middle',
                            transition: 'background 0.15s ease'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = '#FBFDFF'}
                          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          {/* Order ID & Date */}
                          <td style={{ padding: '14px 18px' }}>
                            <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.84rem', fontFamily: 'monospace' }}>
                              {order.id}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                              {order.orderDate}
                            </div>
                          </td>

                          {/* Outlet */}
                          <td style={{ padding: '14px 18px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.86rem' }}>
                                {order.outletName}
                              </span>
                              <span style={{
                                padding: '2px 7px',
                                borderRadius: 10,
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                background: isDealer ? '#ECFDF5' : '#FFFBEB',
                                color: isDealer ? '#059669' : '#D97706',
                                border: `1px solid ${isDealer ? '#A7F3D0' : '#FDE68A'}`
                              }}>
                                {isDealer ? 'Dealer' : 'Vendor'}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.74rem', color: '#64748B', display: 'flex', alignItems: 'center', gap: 4, marginTop: 3 }}>
                              <MapPin size={12} color="#94A3B8" /> {order.city}, {order.state} {order.zone ? `(${order.zone})` : ''}
                            </div>
                          </td>

                          {/* Raised By */}
                          <td style={{ padding: '14px 18px' }}>
                            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>
                              {order.raisedByName}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                              ID: {order.raisedById}
                            </div>
                          </td>

                          {/* Volume & Spec */}
                          <td style={{ padding: '14px 18px' }}>
                            <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.88rem' }}>
                              {order.quantity.toLocaleString()} <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#64748B' }}>Tags</span>
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 160 }}>
                              {order.specName}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 700, marginTop: 2 }}>
                              ₹{order.totalAmount.toLocaleString()} (Paid)
                            </div>
                          </td>

                          {/* Payment & UTR */}
                          <td style={{ padding: '14px 18px' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.76rem', fontWeight: 700, color: '#059669' }}>
                              <CheckCircle2 size={13} /> {order.paymentMode.split(' ')[0]}
                            </div>
                            <div style={{ fontSize: '0.72rem', fontFamily: 'monospace', color: '#475569', marginTop: 3, background: '#F1F5F9', padding: '2px 6px', borderRadius: 4, display: 'inline-block' }}>
                              {order.paymentUtr}
                            </div>
                          </td>

                          {/* Status Badge */}
                          <td style={{ padding: '14px 18px' }}>
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '5px 10px',
                              borderRadius: 16,
                              background: statusCfg.bg,
                              color: statusCfg.color,
                              border: `1px solid ${statusCfg.border}`,
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              whiteSpace: 'nowrap'
                            }}>
                              <StatusIcon size={13} />
                              {statusCfg.label}
                            </span>
                          </td>

                          {/* Logistics / Dispatch */}
                          <td style={{ padding: '14px 18px' }}>
                            {order.status === 'delivered' ? (
                              <div>
                                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#059669', display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <BadgeCheck size={14} /> Delivered
                                </div>
                                <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: 2 }}>
                                  {order.deliveredDate}
                                </div>
                              </div>
                            ) : order.status === 'dispatched' ? (
                              <div>
                                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#7C3AED' }}>
                                  {order.courierPartner}
                                </div>
                                <div style={{ fontSize: '0.7rem', fontFamily: 'monospace', color: '#475569', marginTop: 2 }}>
                                  {order.trackingAwb}
                                </div>
                              </div>
                            ) : order.status === 'printing' ? (
                              <div>
                                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#2563EB' }}>
                                  {order.batchCode}
                                </div>
                                <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: 2 }}>
                                  Printing {order.quantity} units
                                </div>
                              </div>
                            ) : (
                              <div style={{ fontSize: '0.74rem', color: '#D97706', fontWeight: 600 }}>
                                Awaiting Finance Check
                              </div>
                            )}
                          </td>

                          {/* Actions */}
                          <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                              <button
                                onClick={() => setTrackingModalOrder(order)}
                                title="View Realtime Tracking Timeline"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  background: '#EFF6FF',
                                  color: '#2563EB',
                                  border: '1px solid #BFDBFE',
                                  padding: '6px 10px',
                                  borderRadius: 8,
                                  fontSize: '0.74rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                <Truck size={13} />
                                Track
                              </button>

                              <button
                                onClick={() => setInvoiceModalOrder(order)}
                                title="View Delivery Challan & Invoice"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  background: '#F8FAFC',
                                  color: '#475569',
                                  border: '1px solid #CBD5E1',
                                  padding: '6px 9px',
                                  borderRadius: 8,
                                  fontSize: '0.74rem',
                                  cursor: 'pointer'
                                }}
                              >
                                <FileText size={14} />
                              </button>

                              {simulatedRole === 'super_admin' && (
                                <button
                                  onClick={() => setUpdateStatusModalOrder(order)}
                                  title="Advance Stage"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    background: '#FFF0F6',
                                    color: '#FF2B85',
                                    border: '1px solid #FFD6E8',
                                    padding: '6px 9px',
                                    borderRadius: 8,
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  <ArrowRight size={14} />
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
          <QrCodeModal
            stickerId={previewQrState?.stickerId}
            stickerIds={previewQrState?.stickerIds}
            orderContext={previewQrState?.orderContext}
            onClose={() => setPreviewQrState(null)}
          />
        </div>
      )}


      {/* ─────────────────────────────────────────────────────────────────────── */}
      {/* TAB 2: BUSINESS PERSPECTIVE & OUTLETS MATRIX                            */}
      {/* ─────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'analytics' && (
        <div>
          {/* Top Demand Matrix Banner */}
          <div style={{
            background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
            color: '#FFF',
            borderRadius: 16,
            padding: '24px 28px',
            marginBottom: 24,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 20
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <TrendingUp size={20} color="#38BDF8" />
                <span style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#94A3B8', fontWeight: 700 }}>
                  Business Analytics & Fulfillment Matrix
                </span>
              </div>
              <h2 style={{ margin: '0 0 6px 0', fontSize: '1.4rem', fontWeight: 800 }}>
                Outlets QR Supply Demand vs Actual Delivery
              </h2>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#94A3B8', maxWidth: 640 }}>
                Track exactly how many stickers each approved Dealer and Vendor has ordered, how many are generated by production, and how many are delivered in the field.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 24 }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.74rem', color: '#94A3B8', textTransform: 'uppercase' }}>Fulfillment Velocity</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#10B981' }}>
                  {businessMetrics.fulfillmentRate}%
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.74rem', color: '#94A3B8', textTransform: 'uppercase' }}>Active In Transit</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#A855F7' }}>
                  {businessMetrics.totalStickersDispatched.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Outlets Demand & Inventory Table */}
          <div style={{
            background: '#FFF',
            borderRadius: 14,
            border: '1.5px solid #E2E8F0',
            boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
            overflow: 'hidden'
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>
                  Outlets Sticker Distribution Directory
                </h3>
                <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
                  Complete inventory tracking for all approved channel partners
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748B' }}>
                Showing {outletAnalytics.length} approved outlets
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '1.5px solid #E2E8F0', color: '#475569', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Outlet & Type</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Location & Rep</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Orders Count</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Total Ordered</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Generated</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Delivered</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>In Transit</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Fulfillment %</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700, textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {outletAnalytics.map(outlet => {
                    const isDealer = outlet.outletType === 'dealer';
                    return (
                      <tr
                        key={outlet.id}
                        style={{ borderBottom: '1px solid #F1F5F9', verticalAlign: 'middle', transition: 'background 0.15s ease' }}
                        onMouseEnter={(e) => e.currentTarget.style.background = '#FBFDFF'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.86rem' }}>
                            {outlet.name}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                            <span style={{
                              padding: '2px 7px',
                              borderRadius: 10,
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              background: isDealer ? '#ECFDF5' : '#FFFBEB',
                              color: isDealer ? '#059669' : '#D97706',
                              border: `1px solid ${isDealer ? '#A7F3D0' : '#FDE68A'}`
                            }}>
                              {isDealer ? 'Dealer' : 'Vendor'}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{outlet.category}</span>
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}>
                            {outlet.city}, {outlet.state}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: 2 }}>
                            Rep: {outlet.stateRepName} {outlet.zoneRepName ? `• Zone Rep: ${outlet.zoneRepName}` : ''}
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <span style={{
                            padding: '4px 9px',
                            borderRadius: 12,
                            background: '#F1F5F9',
                            color: '#334155',
                            fontSize: '0.76rem',
                            fontWeight: 700
                          }}>
                            {outlet.ordersCount} {outlet.ordersCount === 1 ? 'order' : 'orders'}
                          </span>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.88rem' }}>
                            {outlet.totalOrdered.toLocaleString()}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>tags</div>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 800, color: '#2563EB', fontSize: '0.88rem' }}>
                            {outlet.totalGenerated.toLocaleString()}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>printed</div>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 800, color: '#059669', fontSize: '0.88rem' }}>
                            {outlet.totalDelivered.toLocaleString()}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#059669' }}>active in shop</div>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 700, color: outlet.inTransit > 0 ? '#7C3AED' : '#94A3B8' }}>
                            {outlet.inTransit > 0 ? `${outlet.inTransit.toLocaleString()} units` : '—'}
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ flex: 1, height: 6, width: 60, background: '#F1F5F9', borderRadius: 4, overflow: 'hidden' }}>
                              <div style={{ width: `${outlet.fulfillmentPct}%`, height: '100%', background: outlet.fulfillmentPct === 100 ? '#10B981' : '#FF2B85', borderRadius: 4 }} />
                            </div>
                            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#334155' }}>
                              {outlet.fulfillmentPct}%
                            </span>
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                          <button
                            onClick={() => navigate(outlet.outletType === 'dealer' ? '/orders/state-rep' : '/orders/zone-rep')}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              background: '#FFF0F6',
                              color: '#FF2B85',
                              border: '1px solid #FFD6E8',
                              padding: '6px 12px',
                              borderRadius: 8,
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            <Plus size={13} />
                            Order Stickers
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <QrCodeModal
            stickerId={previewQrState?.stickerId}
            stickerIds={previewQrState?.stickerIds}
            orderContext={previewQrState?.orderContext}
            onClose={() => setPreviewQrState(null)}
          />
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────── */}
      {/* TAB 4: WEBSITE / CUSTOMER ORDERS (RAZORPAY GATEWAY)                     */}
      {/* ─────────────────────────────────────────────────────────────────────── */}
      {activeTab === 'customer_orders' && (
        <div>
          <WebsiteOrdersControlCard />

          {/* Top KPI Metrics for Customer Orders */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 16,
            marginBottom: 20
          }}>
            <div style={{
              background: '#FFF',
              borderRadius: 14,
              padding: '16px 18px',
              border: '1.5px solid #E2E8F0',
              boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
            }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                Total Website Orders
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0F172A', marginTop: 4 }}>
                {customerOrders.length}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 2 }}>
                Placed via carfrndweb portal
              </div>
            </div>

            <div style={{
              background: '#FFF',
              borderRadius: 14,
              padding: '16px 18px',
              border: '1.5px solid #E2E8F0',
              boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
            }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>
                Razorpay Paid Orders
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#059669', marginTop: 4 }}>
                {customerOrders.filter(o => o.paymentStatus === 'PAID').length}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#059669', marginTop: 2 }}>
                100% Cryptographically verified
              </div>
            </div>

            <div style={{
              background: '#FFF',
              borderRadius: 14,
              padding: '16px 18px',
              border: '1.5px solid #E2E8F0',
              boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
            }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#FF2B85', textTransform: 'uppercase' }}>
                Online Revenue Collected
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#FF2B85', marginTop: 4 }}>
                ₹{customerOrders
                  .filter(o => o.paymentStatus === 'PAID')
                  .reduce((acc, o) => acc + (Number(o.totalPrice) || 0), 0)
                  .toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 2 }}>
                Razorpay Gateway Settlement
              </div>
            </div>

            <div style={{
              background: '#FFF',
              borderRadius: 14,
              padding: '16px 18px',
              border: '1.5px solid #E2E8F0',
              boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
            }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#D97706', textTransform: 'uppercase' }}>
                Pending Verification
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#D97706', marginTop: 4 }}>
                {customerOrders.filter(o => o.paymentStatus !== 'PAID').length}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 2 }}>
                Awaiting payment completion
              </div>
            </div>
          </div>

          {/* Search and Action Bar */}
          <div style={{
            background: '#FFF',
            borderRadius: 14,
            padding: '14px 18px',
            border: '1.5px solid #E2E8F0',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 14
          }}>
            {/* Search Input */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: '#F8FAFC',
              border: '1.5px solid #E2E8F0',
              padding: '8px 14px',
              borderRadius: 8,
              flex: '1 1 320px',
              maxWidth: 480
            }}>
              <Search size={16} color="#94A3B8" />
              <input
                type="text"
                value={customerSearchQuery}
                onChange={(e) => setCustomerSearchQuery(e.target.value)}
                placeholder="Search by Order ID, Vehicle No, Phone, or Payment ID..."
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  fontSize: '0.84rem',
                  color: '#0F172A',
                  width: '100%',
                  fontFamily: 'inherit'
                }}
              />
              {customerSearchQuery && (
                <X size={15} color="#94A3B8" style={{ cursor: 'pointer' }} onClick={() => setCustomerSearchQuery('')} />
              )}
            </div>

            {/* Filter and Refresh */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}>
                <span style={{ color: '#64748B', fontWeight: 600 }}>Payment:</span>
                <select
                  value={customerPaymentFilter}
                  onChange={(e) => setCustomerPaymentFilter(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '1.5px solid #CBD5E1',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#0F172A',
                    background: '#FFF',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="ALL">All Payments</option>
                  <option value="PAID">PAID (Razorpay)</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

              <button
                onClick={fetchCustomerOrders}
                disabled={loadingCustomerOrders}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1.5px solid #CBD5E1',
                  background: '#FFF',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color: '#334155',
                  cursor: 'pointer'
                }}
              >
                <RefreshCw size={14} className={loadingCustomerOrders ? 'spin' : ''} style={loadingCustomerOrders ? { animation: 'spin 1s linear infinite' } : {}} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {/* Customer Orders Table */}
          <div style={{
            background: '#FFF',
            borderRadius: 14,
            border: '1.5px solid #E2E8F0',
            overflow: 'hidden',
            boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
          }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ background: '#F8FAFC', borderBottom: '1.5px solid #E2E8F0', color: '#64748B', fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Order ID &amp; Date</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Customer &amp; Contact</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Assigned Serial / QR</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Vehicle &amp; Amount</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Razorpay Status</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Payment ID</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Tracking Number</th>
                    <th style={{ padding: '14px 18px', fontWeight: 700 }}>Shipping &amp; Fulfillment</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingCustomerOrders ? (
                    <tr>
                      <td colSpan={8} style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                          <RefreshCw size={18} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
                          <span>Loading website orders from database...</span>
                        </div>
                      </td>
                    </tr>
                  ) : customerOrders.filter(ord => {
                    if (customerPaymentFilter !== 'ALL' && ord.paymentStatus !== customerPaymentFilter) return false;
                    if (customerSearchQuery) {
                      const q = customerSearchQuery.toLowerCase();
                      const matchId = ord.orderId?.toLowerCase().includes(q);
                      const matchVeh = ord.vehicleNo?.toLowerCase().includes(q);
                      const matchPhone = ord.phone?.toLowerCase().includes(q);
                      const matchPay = ord.paymentId?.toLowerCase().includes(q);
                      const matchTrk = ord.trackingNumber?.toLowerCase().includes(q);
                      if (!matchId && !matchVeh && !matchPhone && !matchPay && !matchTrk) return false;
                    }
                    return true;
                  }).length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: '48px 20px', textAlign: 'center', color: '#64748B' }}>
                        <ShoppingBag size={36} color="#CBD5E1" style={{ marginBottom: 10 }} />
                        <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#334155' }}>
                          No Website Customer Orders Found
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginTop: 4 }}>
                          Orders placed and paid via the customer web portal with Razorpay will appear here in real-time.
                        </div>
                      </td>
                    </tr>
                  ) : (
                    customerOrders
                      .filter(ord => {
                        if (customerPaymentFilter !== 'ALL' && ord.paymentStatus !== customerPaymentFilter) return false;
                        if (customerSearchQuery) {
                          const q = customerSearchQuery.toLowerCase();
                          const matchId = ord.orderId?.toLowerCase().includes(q);
                          const matchVeh = ord.vehicleNo?.toLowerCase().includes(q);
                          const matchPhone = ord.phone?.toLowerCase().includes(q);
                          const matchPay = ord.paymentId?.toLowerCase().includes(q);
                          const matchTrk = ord.trackingNumber?.toLowerCase().includes(q);
                          if (!matchId && !matchVeh && !matchPhone && !matchPay && !matchTrk) return false;
                        }
                        return true;
                      })
                      .map((ord, idx) => {
                        const isPaid = ord.paymentStatus === 'PAID';
                        return (
                          <tr key={ord.id || ord.orderId || idx} style={{ borderBottom: '1px solid #F1F5F9', transition: 'background 0.15s ease' }}>
                            <td style={{ padding: '14px 18px' }}>
                              <div style={{ fontWeight: 800, color: '#0F172A', fontFamily: 'monospace' }}>
                                {ord.orderId}
                              </div>
                              <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: 2 }}>
                                {ord.date}
                              </div>
                            </td>
                            <td style={{ padding: '14px 18px' }}>
                              <div style={{ fontWeight: 700, color: '#0F172A' }}>
                                {ord.name || 'Website Customer'}
                              </div>
                              <div style={{ fontSize: '0.76rem', color: '#475569', fontFamily: 'monospace' }}>
                                {ord.phone || '—'}
                              </div>
                              {ord.email && (
                                <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                                  {ord.email}
                                </div>
                              )}
                            </td>
                            <td style={{ padding: '14px 18px' }}>
                              {ord.primarySerial || (ord.serialNumbers && ord.serialNumbers.length > 0) ? (
                                (() => {
                                  const allSerials = ord.serialNumbers?.length
                                    ? ord.serialNumbers
                                    : [ord.primarySerial].filter(Boolean);
                                  const orderCtx = {
                                    orderId: ord.orderId,
                                    vehicleNo: ord.vehicleNo,
                                    customerName: ord.name,
                                  };
                                  return (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                        {allSerials.map((sn) => (
                                          <button
                                            key={sn}
                                            type="button"
                                            title={`Preview & download ${sn}`}
                                            onClick={() => openQrPreview(sn, allSerials, orderCtx)}
                                            style={{
                                              display: 'inline-block',
                                              background: '#FFF0F6',
                                              border: '1px solid #FFD6E8',
                                              color: '#BE185D',
                                              padding: '2px 7px',
                                              borderRadius: 6,
                                              fontWeight: 800,
                                              fontSize: '0.75rem',
                                              fontFamily: 'monospace',
                                              cursor: 'pointer',
                                            }}
                                          >
                                            {sn}
                                          </button>
                                        ))}
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => openQrPreview(ord.primarySerial || allSerials[0], allSerials, orderCtx)}
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 5,
                                          background: '#F8FAFC',
                                          border: '1px solid #CBD5E1',
                                          borderRadius: 6,
                                          padding: '4px 9px',
                                          fontSize: '0.72rem',
                                          fontWeight: 700,
                                          color: '#0F172A',
                                          cursor: 'pointer',
                                          width: 'fit-content',
                                        }}
                                      >
                                        <QrCode size={12} color="#FF2B85" />{' '}
                                        {allSerials.length > 1
                                          ? `View / Print All (${allSerials.length}) QRs`
                                          : 'View / Print QR'}
                                      </button>
                                    </div>
                                  );
                                })()
                              ) : (
                                <span style={{ color: '#94A3B8', fontSize: '0.78rem' }}>—</span>
                              )}
                            </td>
                            <td style={{ padding: '14px 18px' }}>
                              <span style={{
                                display: 'inline-block',
                                background: '#F1F5F9',
                                border: '1px solid #CBD5E1',
                                padding: '3px 8px',
                                borderRadius: 6,
                                fontWeight: 700,
                                fontSize: '0.78rem',
                                color: '#1E293B',
                                letterSpacing: '0.04em'
                              }}>
                                {ord.vehicleNo || 'Pending Activation'}
                              </span>
                              <div style={{ fontWeight: 800, color: '#0F172A', marginTop: 4 }}>
                                ₹{ord.totalPrice || 490}
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                                {ord.quantity || 1} tag(s)
                              </div>
                            </td>
                            <td style={{ padding: '14px 18px' }}>
                              <span style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '4px 10px',
                                borderRadius: 16,
                                background: isPaid ? '#ECFDF5' : '#FEF3C7',
                                color: isPaid ? '#065F46' : '#92400E',
                                fontSize: '0.74rem',
                                fontWeight: 700
                              }}>
                                {isPaid ? <CheckCircle2 size={13} color="#059669" /> : <Clock size={13} color="#D97706" />}
                                {isPaid ? 'PAID via Razorpay' : 'Pending Payment'}
                              </span>
                            </td>
                            <td style={{ padding: '14px 18px' }}>
                              {ord.paymentId ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <code style={{
                                    background: '#F8FAFC',
                                    border: '1px solid #E2E8F0',
                                    padding: '2px 6px',
                                    borderRadius: 4,
                                    fontSize: '0.75rem',
                                    color: '#0F172A',
                                    fontWeight: 600
                                  }}>
                                    {ord.paymentId}
                                  </code>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard?.writeText(ord.paymentId);
                                      setCopiedPayId(ord.paymentId);
                                      setTimeout(() => setCopiedPayId(null), 2000);
                                    }}
                                    title="Copy Razorpay Payment ID"
                                    style={{
                                      background: 'transparent',
                                      border: 'none',
                                      cursor: 'pointer',
                                      padding: 2,
                                      display: 'flex',
                                      alignItems: 'center',
                                      color: copiedPayId === ord.paymentId ? '#059669' : '#94A3B8'
                                    }}
                                  >
                                    {copiedPayId === ord.paymentId ? <Check size={13} /> : <Copy size={13} />}
                                  </button>
                                </div>
                              ) : (
                                <span style={{ color: '#94A3B8', fontSize: '0.78rem' }}>None</span>
                              )}
                            </td>
                            <td style={{ padding: '14px 18px' }}>
                              {editingTrackingOrderId === ord.id ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <input
                                    type="text"
                                    value={trackingDraft}
                                    onChange={(e) => setTrackingDraft(e.target.value.toUpperCase())}
                                    placeholder="TRK / AWB No."
                                    style={{
                                      width: 120,
                                      fontSize: '0.74rem',
                                      fontFamily: 'monospace',
                                      padding: '4px 6px',
                                      borderRadius: 6,
                                      border: '1px solid #94A3B8',
                                    }}
                                  />
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const nextTrk = trackingDraft.trim();
                                      if (!nextTrk) return;
                                      try {
                                        const d = await api.updateCustomerOrderStatus(ord.id, { trackingNumber: nextTrk });
                                        const updatedTrk = d.order?.trackingNumber || nextTrk;
                                        setCustomerOrders((prev) =>
                                          prev.map((o) => (o.id === ord.id ? { ...o, trackingNumber: updatedTrk } : o))
                                        );
                                        setEditingTrackingOrderId(null);
                                        showToast(`Tracking number updated to ${updatedTrk}`);
                                      } catch (err) {
                                        console.error(err);
                                      }
                                    }}
                                    style={{
                                      background: '#059669',
                                      color: '#FFF',
                                      border: 'none',
                                      borderRadius: 6,
                                      padding: '4px 8px',
                                      fontSize: '0.72rem',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingTrackingOrderId(null)}
                                    style={{
                                      background: '#F1F5F9',
                                      color: '#475569',
                                      border: 'none',
                                      borderRadius: 6,
                                      padding: '4px 6px',
                                      fontSize: '0.72rem',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    ×
                                  </button>
                                </div>
                              ) : (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <div style={{ fontSize: '0.78rem', color: '#475569', fontFamily: 'monospace', fontWeight: 700 }}>
                                    {ord.trackingNumber || 'TRK-PENDING'}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingTrackingOrderId(ord.id);
                                      setTrackingDraft(ord.trackingNumber || '');
                                    }}
                                    style={{
                                      background: '#F8FAFC',
                                      border: '1px solid #E2E8F0',
                                      borderRadius: 5,
                                      padding: '2px 6px',
                                      fontSize: '0.68rem',
                                      fontWeight: 700,
                                      color: '#475569',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    Edit
                                  </button>
                                </div>
                              )}
                            </td>
                            <td style={{ padding: '14px 18px', maxWidth: 240 }}>
                              <div style={{
                                fontSize: '0.78rem',
                                color: '#475569',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                marginBottom: 6
                              }} title={ord.address}>
                                {ord.address || 'Standard Doorstep Delivery'}
                              </div>
                              <select
                                value={ord.status || 'Confirmed'}
                                onChange={async (e) => {
                                  const nextStatus = e.target.value;
                                  try {
                                    const data = await api.updateCustomerOrderStatus(ord.id, { status: nextStatus });
                                    setCustomerOrders((prev) =>
                                      prev.map((o) =>
                                        o.id === ord.id
                                          ? { ...o, status: data.order?.status || nextStatus, updatedAt: data.order?.updatedAt }
                                          : o
                                      )
                                    );
                                    showToast(`Order ${ord.orderId} updated to ${nextStatus} — synced to Customer Account`);
                                  } catch (err) {
                                    console.error(err);
                                  }
                                }}
                                style={{
                                  fontSize: '0.74rem',
                                  fontWeight: 700,
                                  padding: '4px 8px',
                                  borderRadius: 6,
                                  border: '1px solid #CBD5E1',
                                  background: '#F8FAFC',
                                  color: '#0F172A',
                                  cursor: 'pointer'
                                }}
                              >
                                <option value="Confirmed">Confirmed</option>
                                <option value="Printed">Printed & Encoded</option>
                                <option value="Dispatched">Dispatched</option>
                                <option value="Out for Delivery">Out for Delivery</option>
                                <option value="Delivered">Delivered</option>
                              </select>
                            </td>
                          </tr>
                        );
                      })
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <QrCodeModal
            stickerId={previewQrState?.stickerId}
            stickerIds={previewQrState?.stickerIds}
            orderContext={previewQrState?.orderContext}
            onClose={() => setPreviewQrState(null)}
          />
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: REALTIME TRACKING TIMELINE MODAL                               */}
      {/* ─────────────────────────────────────────────────────────────────────── */}
      {trackingModalOrder && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20
        }}>
          <div style={{
            background: '#FFF',
            borderRadius: 18,
            width: '100%',
            maxWidth: 680,
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            border: '1px solid #E2E8F0'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <div style={{ background: '#FFF0F6', padding: 6, borderRadius: 8 }}>
                    <Truck size={18} color="#FF2B85" />
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                    Live Order & Courier Tracking
                  </h3>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748B' }}>
                  Order ID: <strong style={{ color: '#0F172A', fontFamily: 'monospace' }}>{trackingModalOrder.id}</strong> • Outlet: {trackingModalOrder.outletName}
                </div>
              </div>
              <button
                onClick={() => setTrackingModalOrder(null)}
                style={{ background: '#F1F5F9', border: 'none', borderRadius: 8, padding: 8, cursor: 'pointer' }}
              >
                <X size={18} color="#475569" />
              </button>
            </div>

            {/* Courier Dispatch Card */}
            {trackingModalOrder.courierPartner && trackingModalOrder.status !== 'payment_confirmed' && (
              <div style={{
                background: '#F8FAFC',
                border: '1.5px solid #E2E8F0',
                borderRadius: 12,
                padding: '16px',
                marginBottom: 24,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12
              }}>
                <div>
                  <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', color: '#64748B', fontWeight: 700 }}>
                    Logistics Partner
                  </div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>
                    {trackingModalOrder.courierPartner}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#475569', fontFamily: 'monospace', marginTop: 2 }}>
                    Tracking AWB: <strong>{trackingModalOrder.trackingAwb}</strong>
                  </div>
                </div>

                {trackingModalOrder.trackingUrl && (
                  <a
                    href={trackingModalOrder.trackingUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: '#0F172A',
                      color: '#FFF',
                      padding: '8px 14px',
                      borderRadius: 8,
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      textDecoration: 'none'
                    }}
                  >
                    Open Courier Portal
                    <ExternalLink size={13} />
                  </a>
                )}
              </div>
            )}

            {/* Timeline Stepper */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#FF2B85', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16 }}>
                Lifecycle Progression from Payment to Delivery
              </div>

              <div style={{ position: 'relative', paddingLeft: 28 }}>
                <div style={{
                  position: 'absolute',
                  left: 10,
                  top: 8,
                  bottom: 12,
                  width: 2,
                  background: '#E2E8F0'
                }} />

                {trackingModalOrder.timeline.map((item, idx) => {
                  const isDone = item.completed;
                  return (
                    <div key={idx} style={{ position: 'relative', marginBottom: 20 }}>
                      <div style={{
                        position: 'absolute',
                        left: -28,
                        top: 2,
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        background: isDone ? '#10B981' : '#CBD5E1',
                        border: '3px solid #FFF',
                        boxShadow: '0 0 0 1.5px ' + (isDone ? '#10B981' : '#E2E8F0'),
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FFF',
                        fontSize: '0.65rem'
                      }}>
                        {isDone ? <Check size={11} strokeWidth={3} /> : (idx + 1)}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 6 }}>
                        <div style={{ fontSize: '0.86rem', fontWeight: 700, color: isDone ? '#0F172A' : '#94A3B8' }}>
                          {item.step}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: isDone ? '#059669' : '#94A3B8', fontWeight: 600 }}>
                          {item.time}
                        </div>
                      </div>

                      {item.note && (
                        <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: 4, lineHeight: 1.4 }}>
                          {item.note}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Serial Code & Delivery Details Footer */}
            <div style={{
              background: '#FFF0F6',
              border: '1.5px solid #FFD6E8',
              borderRadius: 12,
              padding: '14px',
              fontSize: '0.8rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#64748B' }}>Allocated QR Serial Range:</span>
                <span style={{ fontWeight: 700, color: '#0F172A', fontFamily: 'monospace' }}>
                  {trackingModalOrder.serialStart} - {trackingModalOrder.serialEnd} ({trackingModalOrder.quantity} units)
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#64748B' }}>Delivery Address:</span>
                <span style={{ fontWeight: 600, color: '#0F172A', textAlign: 'right', maxWidth: 320 }}>
                  {trackingModalOrder.deliveryAddress}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748B' }}>Verified Payment UTR:</span>
                <span style={{ fontWeight: 700, color: '#059669', fontFamily: 'monospace' }}>
                  {trackingModalOrder.paymentUtr} (₹{trackingModalOrder.totalAmount.toLocaleString()})
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: INVOICE & DELIVERY CHALLAN MODAL                               */}
      {/* ─────────────────────────────────────────────────────────────────────── */}
      {invoiceModalOrder && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20
        }}>
          <div style={{
            background: '#FFF',
            borderRadius: 18,
            width: '100%',
            maxWidth: 650,
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '32px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            border: '1px solid #E2E8F0'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#FF2B85', letterSpacing: '-0.02em' }}>
                  CARFRND
                </div>
                <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>
                  Official Delivery Challan & Commercial Supply Invoice
                </div>
              </div>
              <button
                onClick={() => setInvoiceModalOrder(null)}
                style={{ background: '#F1F5F9', border: 'none', borderRadius: 8, padding: 8, cursor: 'pointer' }}
              >
                <X size={18} color="#475569" />
              </button>
            </div>

            <div style={{ borderTop: '2px solid #0F172A', borderBottom: '1px solid #E2E8F0', padding: '16px 0', marginBottom: 20, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#64748B', fontWeight: 700 }}>Consignee / Billed To:</div>
                <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0F172A', marginTop: 2 }}>{invoiceModalOrder.outletName}</div>
                <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: 2 }}>{invoiceModalOrder.deliveryAddress}</div>
                <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: 2 }}>Contact: {invoiceModalOrder.contactPerson} ({invoiceModalOrder.contactPhone})</div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#64748B', fontWeight: 700 }}>Order & Dispatch Meta:</div>
                <div style={{ fontSize: '0.8rem', color: '#0F172A', marginTop: 2 }}>Challan No: <strong>{invoiceModalOrder.id}</strong></div>
                <div style={{ fontSize: '0.8rem', color: '#0F172A', marginTop: 2 }}>Date: {invoiceModalOrder.orderDate}</div>
                <div style={{ fontSize: '0.8rem', color: '#0F172A', marginTop: 2 }}>Batch: {invoiceModalOrder.batchCode}</div>
                <div style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 700, marginTop: 2 }}>Payment Ref: {invoiceModalOrder.paymentUtr}</div>
              </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', marginBottom: 20 }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '1.5px solid #CBD5E1', fontSize: '0.74rem', textTransform: 'uppercase' }}>
                  <th style={{ padding: '10px', textAlign: 'left' }}>Item Description</th>
                  <th style={{ padding: '10px', textAlign: 'center' }}>HSN</th>
                  <th style={{ padding: '10px', textAlign: 'right' }}>Qty</th>
                  <th style={{ padding: '10px', textAlign: 'right' }}>Rate</th>
                  <th style={{ padding: '10px', textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '12px 10px' }}>
                    <div style={{ fontWeight: 700, color: '#0F172A' }}>{invoiceModalOrder.specName}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B', fontFamily: 'monospace' }}>
                      Serial: {invoiceModalOrder.serialStart} to {invoiceModalOrder.serialEnd}
                    </div>
                  </td>
                  <td style={{ padding: '12px 10px', textAlign: 'center', color: '#64748B' }}>4911</td>
                  <td style={{ padding: '12px 10px', textAlign: 'right', fontWeight: 700 }}>{invoiceModalOrder.quantity.toLocaleString()}</td>
                  <td style={{ padding: '12px 10px', textAlign: 'right' }}>₹{invoiceModalOrder.unitPrice}</td>
                  <td style={{ padding: '12px 10px', textAlign: 'right', fontWeight: 700 }}>₹{invoiceModalOrder.subtotal.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
              <div style={{ width: 240, fontSize: '0.82rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: '#64748B' }}>Taxable Value:</span>
                  <span style={{ fontWeight: 700 }}>₹{invoiceModalOrder.subtotal.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: '#64748B' }}>IGST / GST (18%):</span>
                  <span style={{ fontWeight: 700 }}>₹{invoiceModalOrder.taxGst.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1.5px solid #0F172A', paddingTop: 8, fontSize: '0.94rem' }}>
                  <span style={{ fontWeight: 800 }}>Total Paid:</span>
                  <span style={{ fontWeight: 900, color: '#FF2B85' }}>₹{invoiceModalOrder.totalAmount.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                onClick={() => window.print()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: '#0F172A',
                  color: '#FFF',
                  padding: '10px 18px',
                  borderRadius: 10,
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <Download size={15} />
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 3: SUPER ADMIN UPDATE ORDER STATUS MODAL                          */}
      {/* ─────────────────────────────────────────────────────────────────────── */}
      {updateStatusModalOrder && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(6px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20
        }}>
          <div style={{
            background: '#FFF',
            borderRadius: 20,
            width: '100%',
            maxWidth: 540,
            padding: '28px',
            boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
            border: '1px solid #E2E8F0',
            animation: 'modalPop 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: '#FFF0F6',
                  color: '#FF2B85',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <TrendingUp size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800, color: '#0F172A' }}>
                    Advance Order Lifecycle Stage
                  </h3>
                  <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: 2 }}>
                    Update order progress & log dispatch/delivery details
                  </div>
                </div>
              </div>
              <button
                onClick={() => setUpdateStatusModalOrder(null)}
                style={{ background: '#F1F5F9', border: 'none', borderRadius: 8, padding: 8, cursor: 'pointer' }}
              >
                <X size={18} color="#475569" />
              </button>
            </div>

            <div style={{
              background: '#F8FAFC',
              borderRadius: 10,
              padding: '12px 16px',
              marginBottom: 16,
              border: '1px solid #E2E8F0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.8rem'
            }}>
              <div>
                <span style={{ color: '#64748B' }}>Order ID: </span>
                <strong style={{ color: '#0F172A', fontFamily: 'monospace' }}>{updateStatusModalOrder.id}</strong>
              </div>
              <div>
                <span style={{ color: '#64748B' }}>Current Stage: </span>
                <strong style={{ color: ORDER_STATUS_CONFIG[updateStatusModalOrder.status]?.color || '#FF2B85' }}>
                  {ORDER_STATUS_CONFIG[updateStatusModalOrder.status]?.label}
                </strong>
              </div>
            </div>

            {statusModalError && (
              <div style={{
                background: '#FEF2F2',
                border: '1px solid #FCA5A5',
                color: '#DC2626',
                borderRadius: 8,
                padding: '10px 14px',
                fontSize: '0.82rem',
                fontWeight: 600,
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}>
                <AlertCircle size={16} />
                <span>{statusModalError}</span>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {updateStatusModalOrder.status === 'payment_confirmed' && (
                <div style={{ background: '#EFF6FF', border: '1.5px solid #BFDBFE', borderRadius: 12, padding: 18 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, color: '#2563EB', fontWeight: 800, fontSize: '0.92rem' }}>
                    <Printer size={20} />
                    <span>Next Stage: QR Generation & Printing</span>
                  </div>
                  <p style={{ margin: '0 0 16px', fontSize: '0.78rem', color: '#475569', lineHeight: 1.5 }}>
                    Payment has been verified. Advancing will allocate serial print batch ({updateStatusModalOrder.serialStart} - {updateStatusModalOrder.serialEnd}) into the UV printing queue.
                  </p>
                  <button
                    onClick={() => handleUpdateStatus(updateStatusModalOrder.id, 'printing')}
                    style={{
                      width: '100%',
                      padding: '12px 18px',
                      borderRadius: 10,
                      background: 'linear-gradient(135deg, #2563EB, #1D4ED8)',
                      border: 'none',
                      color: '#FFF',
                      fontSize: '0.86rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)'
                    }}
                  >
                    <Printer size={18} />
                    <span>Verify Payment & Start Printing</span>
                  </button>
                </div>
              )}

              {updateStatusModalOrder.status === 'printing' && (
                <div style={{ background: '#F5F3FF', border: '1.5px solid #DDD6FE', borderRadius: 12, padding: 18 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, color: '#7C3AED', fontWeight: 800, fontSize: '0.92rem' }}>
                    <Truck size={20} />
                    <span>Next Stage: Dispatch via Courier</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#4C1D95', marginBottom: 4 }}>
                        Courier Partner Name:
                      </label>
                      <input
                        type="text"
                        value={statusCourierPartner}
                        onChange={(e) => setStatusCourierPartner(e.target.value)}
                        placeholder="e.g. Blue Dart Express, DTDC, Delhivery"
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: 8,
                          border: '1.5px solid #C4B5FD',
                          fontSize: '0.86rem',
                          color: '#0F172A',
                          background: '#FFF',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#4C1D95', marginBottom: 4 }}>
                        Courier AWB / Tracking Consignment Number:
                      </label>
                      <input
                        type="text"
                        value={statusTrackingAwb}
                        onChange={(e) => setStatusTrackingAwb(e.target.value)}
                        placeholder="e.g. BLUEDART-987654321"
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: 8,
                          border: '1.5px solid #C4B5FD',
                          fontSize: '0.86rem',
                          color: '#0F172A',
                          background: '#FFF',
                          fontFamily: 'monospace',
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (!statusTrackingAwb.trim()) {
                        setStatusModalError('Please enter the Courier AWB / Tracking number.');
                        return;
                      }
                      handleUpdateStatus(updateStatusModalOrder.id, 'dispatched', {
                        partner: statusCourierPartner.trim() || 'Blue Dart Express',
                        awb: statusTrackingAwb.trim()
                      });
                    }}
                    style={{
                      width: '100%',
                      padding: '12px 18px',
                      borderRadius: 10,
                      background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
                      border: 'none',
                      color: '#FFF',
                      fontSize: '0.86rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      boxShadow: '0 4px 12px rgba(124, 58, 237, 0.25)'
                    }}
                  >
                    <Truck size={18} />
                    <span>Confirm Dispatch & Update Stage</span>
                  </button>
                </div>
              )}

              {updateStatusModalOrder.status === 'dispatched' && (
                <div style={{ background: '#ECFDF5', border: '1.5px solid #A7F3D0', borderRadius: 12, padding: 18 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, color: '#059669', fontWeight: 800, fontSize: '0.92rem' }}>
                    <CheckCircle2 size={20} />
                    <span>Next Stage: Mark as Delivered & Activate QR Stickers</span>
                  </div>
                  <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#065F46', marginBottom: 4 }}>
                      Name of Receiver / Store Manager who received the stickers:
                    </label>
                    <input
                      type="text"
                      value={statusReceiverName}
                      onChange={(e) => setStatusReceiverName(e.target.value)}
                      placeholder="e.g. K. Ramesh (Store Manager)"
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: 8,
                        border: '1.5px solid #6EE7B7',
                        fontSize: '0.86rem',
                        color: '#0F172A',
                        background: '#FFF',
                        boxSizing: 'border-box'
                      }}
                    />
                    <div style={{ fontSize: '0.72rem', color: '#059669', marginTop: 6, lineHeight: 1.4 }}>
                      Consignment will be marked delivered, handover timestamp logged, and all serialized QR stickers in this batch will be activated in the CarFrnd registry.
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (!statusReceiverName.trim()) {
                        setStatusModalError('Please enter the name of the receiver / store manager.');
                        return;
                      }
                      handleUpdateStatus(updateStatusModalOrder.id, 'delivered', {
                        receivedBy: statusReceiverName.trim()
                      });
                    }}
                    style={{
                      width: '100%',
                      padding: '12px 18px',
                      borderRadius: 10,
                      background: 'linear-gradient(135deg, #059669, #047857)',
                      border: 'none',
                      color: '#FFF',
                      fontSize: '0.86rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)'
                    }}
                  >
                    <CheckCircle2 size={18} />
                    <span>Mark as Delivered & Activate QR Stickers</span>
                  </button>
                </div>
              )}

              {updateStatusModalOrder.status === 'delivered' && (
                <div style={{ padding: '24px 16px', background: '#F8FAFC', borderRadius: 12, border: '1px solid #E2E8F0', fontSize: '0.86rem', color: '#059669', fontWeight: 700, textAlign: 'center' }}>
                  <CheckCircle2 size={32} color="#059669" style={{ margin: '0 auto 8px', display: 'block' }} />
                  <div>This order has already been fully delivered and activated in the field.</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 500, marginTop: 4 }}>
                    Delivered on: {updateStatusModalOrder.deliveredDate || 'Completed'} • Received by: {updateStatusModalOrder.receivedBy || updateStatusModalOrder.contactPerson}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 4: ORDER PLACED SUCCESS BANNER MODAL                             */}
      {/* ─────────────────────────────────────────────────────────────────────── */}
      {successOrderData && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(5px)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20
        }}>
          <div style={{
            background: '#FFF',
            borderRadius: 20,
            width: '100%',
            maxWidth: 540,
            padding: '32px',
            textAlign: 'center',
            boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
            border: '1px solid #E2E8F0'
          }}>
            <div style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: '#ECFDF5',
              border: '2px solid #A7F3D0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              color: '#059669'
            }}>
              <CheckCircle2 size={36} />
            </div>

            <h3 style={{ margin: '0 0 6px 0', fontSize: '1.4rem', fontWeight: 900, color: '#0F172A' }}>
              Sticker Order Placed Successfully!
            </h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '0.84rem', color: '#64748B' }}>
              Payment confirmed with UTR: <strong style={{ color: '#059669' }}>{successOrderData.paymentUtr}</strong>
            </p>

            <div style={{
              background: '#F8FAFC',
              border: '1.5px solid #E2E8F0',
              borderRadius: 14,
              padding: '16px',
              textAlign: 'left',
              fontSize: '0.82rem',
              marginBottom: 24
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#64748B' }}>Order Tracking ID:</span>
                <span style={{ fontWeight: 800, color: '#0F172A', fontFamily: 'monospace' }}>{successOrderData.id}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#64748B' }}>Destination Outlet:</span>
                <span style={{ fontWeight: 700, color: '#0F172A' }}>{successOrderData.outletName}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#64748B' }}>Stickers Quantity:</span>
                <span style={{ fontWeight: 800, color: '#FF2B85' }}>{successOrderData.quantity.toLocaleString()} units</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#64748B' }}>QR Serial Range:</span>
                <span style={{ fontWeight: 700, color: '#2563EB', fontFamily: 'monospace' }}>{successOrderData.serialStart} - {successOrderData.serialEnd}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748B' }}>Amount Paid:</span>
                <span style={{ fontWeight: 800, color: '#059669' }}>₹{successOrderData.totalAmount.toLocaleString()}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button
                onClick={() => {
                  const ord = successOrderData;
                  setSuccessOrderData(null);
                  setTrackingModalOrder(ord);
                  handleTabChange('orders');
                }}
                style={{
                  flex: 1,
                  background: 'linear-gradient(135deg, #FF2B85 0%, #D81B60 100%)',
                  color: '#FFF',
                  border: 'none',
                  padding: '12px',
                  borderRadius: 10,
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Track Live Order
              </button>
              <button
                onClick={() => {
                  setSuccessOrderData(null);
                  handleTabChange('orders');
                }}
                style={{
                  background: '#F1F5F9',
                  color: '#334155',
                  border: '1px solid #CBD5E1',
                  padding: '12px 20px',
                  borderRadius: 10,
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Go to Orders List
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
