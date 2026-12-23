/**
 * Centralized API & Domain Configuration for CarFrnd Command Center
 */

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '' : 'http://localhost:5100')).replace(/\/+$/, '');
export const FIND_OWNER_DOMAIN = (import.meta.env.VITE_PUBLIC_WEBSITE_URL || 'http://localhost:5175').replace(/\/+$/, '');

export const API_ENDPOINTS = {
  health: `${API_BASE_URL}/api/health`,
  cities: `${API_BASE_URL}/api/config/cities`,

  // Overview & Analytics
  overviewStats: `${API_BASE_URL}/api/overview/stats`,
  liveScans: `${API_BASE_URL}/api/overview/live-scans`,

  // QR Stickers & Batches
  listQR: `${API_BASE_URL}/api/qr`,
  allTags: `${API_BASE_URL}/api/qr`,
  publicScan: (token) => `${FIND_OWNER_DOMAIN}/qr/${encodeURIComponent(token)}`,
  publicScanApi: (token) => `${API_BASE_URL}/api/public/qr/${encodeURIComponent(token)}`,
  batches: `${API_BASE_URL}/api/batches`,
  recordBatchDownload: `${API_BASE_URL}/api/batches/record-download`,
  batchFilterOptions: `${API_BASE_URL}/api/batches/filter-options`,

  // Settings (Pricing, Privacy, Parking Reasons, Payment Gateway)
  parkingReasons: `${API_BASE_URL}/api/settings/parking-reasons`,
  parkingReasonById: (id) => `${API_BASE_URL}/api/settings/parking-reasons/${id}`,
  pricingSettings: `${API_BASE_URL}/api/settings/pricing`,
  privacySettings: `${API_BASE_URL}/api/settings/privacy`,
  paymentSettings: `${API_BASE_URL}/api/settings/payment-gateway`,
  paymentsKey: `${API_BASE_URL}/api/payments/key`,

  // Onboarding
  onboarding: `${API_BASE_URL}/api/onboarding`,
  onboardingStatus: (id) => `${API_BASE_URL}/api/onboarding/${encodeURIComponent(id)}/status`,

  // Staff & Hierarchy
  staff: `${API_BASE_URL}/api/staff`,
  staffById: (id) => `${API_BASE_URL}/api/staff/${id}`,

  // Leads & Pipeline CRM
  leads: `${API_BASE_URL}/api/leads`,
  leadById: (id) => `${API_BASE_URL}/api/leads/${id}`,
  checkDuplicateLead: `${API_BASE_URL}/api/leads/check-duplicate`,
  leadActivities: (id) => `${API_BASE_URL}/api/leads/${id}/activities`,
  leadFollowups: `${API_BASE_URL}/api/leads/followups/all`,
  completeFollowup: (id) => `${API_BASE_URL}/api/leads/followups/${id}/complete`,
  convertLead: (id) => `${API_BASE_URL}/api/leads/${id}/convert`,

  // Incentives, Payouts & Cash
  incentives: `${API_BASE_URL}/api/incentives`,
  approveIncentive: (id) => `${API_BASE_URL}/api/incentives/${id}/approve`,
  releasePayout: (id) => `${API_BASE_URL}/api/incentives/${id}/release-payout`,
  reverseIncentive: (id) => `${API_BASE_URL}/api/incentives/${id}/reverse`,
  cashCollections: `${API_BASE_URL}/api/cash-collections`,
  verifyCash: (id) => `${API_BASE_URL}/api/cash-collections/${id}/verify`,

  // Businesses & Branches
  businesses: `${API_BASE_URL}/api/businesses`,
  branches: `${API_BASE_URL}/api/branches`,
  businessBranches: (id) => `${API_BASE_URL}/api/businesses/${id}/branches`,
  vendorBadges: `${API_BASE_URL}/api/vendor-badges`,

  // Service Bookings
  serviceBookings: `${API_BASE_URL}/api/service-bookings`,
  updateBookingStatus: (id) => `${API_BASE_URL}/api/service-bookings/${id}/status`,

  // Sticker Print Tracker & Printing Shops
  printJobs: `${API_BASE_URL}/api/print-jobs`,
  printJobById: (id) => `${API_BASE_URL}/api/print-jobs/${id}`,
  updatePrintJobStatus: (id) => `${API_BASE_URL}/api/print-jobs/${id}/status`,
  recordPrintDelivery: (id) => `${API_BASE_URL}/api/print-jobs/${id}/delivery`,
  printShops: `${API_BASE_URL}/api/print-shops`,
  printShopById: (id) => `${API_BASE_URL}/api/print-shops/${id}`,

  // Customer Orders & Role Orders
  customerOrders: `${API_BASE_URL}/api/customer/orders`,
  customerOrderStatus: (id) => `${API_BASE_URL}/api/customer/orders/${id}/status`,
  roleOrders: `${API_BASE_URL}/api/role-orders`,
  roleOrderStatus: (id) => `${API_BASE_URL}/api/role-orders/${id}/status`,

  // Complaints
  complaints: `${API_BASE_URL}/api/complaints`,
  complaintStatus: (id) => `${API_BASE_URL}/api/complaints/${id}/status`,

  // Commissions & Payouts
  commissionStats: `${API_BASE_URL}/api/commissions/stats`,
  commissionPayouts: `${API_BASE_URL}/api/commissions/payouts`,
  commissionPartners: `${API_BASE_URL}/api/commissions/partners`,
  commissionRules: `${API_BASE_URL}/api/commissions/rules`,
  commissionRuleById: (id) => `${API_BASE_URL}/api/commissions/rules/${id}`,
};

export function getAuthHeaders(customHeaders = {}) {
  const token =
    typeof localStorage !== 'undefined'
      ? localStorage.getItem('carfrnd_dashboard_token') || localStorage.getItem('carfrnd_admin_token')
      : null;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...customHeaders,
  };
}
