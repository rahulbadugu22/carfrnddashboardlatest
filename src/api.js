const API_BASE = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '' : 'http://localhost:5100')).replace(/\/+$/, '');

const TOKEN_KEY = 'carfrnd_dashboard_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs || 15000);
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  login: (identifier, password) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    }),
  me: () => apiRequest('/api/auth/me'),
  changeOwnPassword: (current_password, new_password) =>
    apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password }),
    }),
  getSummary: () => apiRequest('/api/dashboard/summary'),

  // Apartments
  getApartments: () => apiRequest('/api/apartments'),
  createApartment: (payload) =>
    apiRequest('/api/apartments', { method: 'POST', body: JSON.stringify(payload) }),
  updateApartment: (id, payload) =>
    apiRequest(`/api/apartments/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  // Sectors & QR Stickers & Customers
  getSectors: () => apiRequest('/api/qr/sectors'),
  createSector: (payload) =>
    apiRequest('/api/qr/sectors', { method: 'POST', body: JSON.stringify(payload) }),
  updateSector: (id, payload) =>
    apiRequest(`/api/qr/sectors/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteSector: (id) =>
    apiRequest(`/api/qr/sectors/${id}`, { method: 'DELETE' }),
  getQrDesign: () => apiRequest('/api/settings/qr-design'),
  saveQrDesign: (design) =>
    apiRequest('/api/settings/qr-design', { method: 'PUT', body: JSON.stringify({ design }) }),
  getQrStickers: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/api/qr${qs ? `?${qs}` : ''}`);
  },
  getQrImage: (stickerId, color) =>
    apiRequest(`/api/qr/${encodeURIComponent(stickerId)}/image${color ? `?color=${encodeURIComponent(color)}` : ''}`),
  generateQrs: (payload) =>
    apiRequest('/api/qr/generate', { method: 'POST', body: JSON.stringify(payload) }),
  getQrBatches: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/api/qr/batches${qs ? `?${qs}` : ''}`);
  },
  getQrBatchStickers: (batchId) =>
    apiRequest(`/api/qr/batches/${encodeURIComponent(batchId)}/stickers`),
  regenerateQrBatch: (batchId, payload) =>
    apiRequest(`/api/qr/batches/${encodeURIComponent(batchId)}/regenerate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  activateQr: (stickerId) =>
    apiRequest(`/api/qr/${encodeURIComponent(stickerId)}/activate`, { method: 'PATCH' }),
  deactivateQr: (stickerId) =>
    apiRequest(`/api/qr/${encodeURIComponent(stickerId)}/deactivate`, { method: 'PATCH' }),
  reassignQr: (stickerId, payload) =>
    apiRequest(`/api/qr/${encodeURIComponent(stickerId)}/reassign`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getCustomers: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/api/qr/directory/customers${qs ? `?${qs}` : ''}`);
  },
  updateCustomerAccountStatus: (phone, status) =>
    apiRequest(`/api/qr/directory/customers/${encodeURIComponent(phone)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getNotifySubscribers: () => apiRequest('/api/notify-subscribers'),
  updateNotifySubscriberStatus: (id, status) =>
    apiRequest(`/api/notify-subscribers/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteNotifySubscriber: (id) =>
    apiRequest(`/api/notify-subscribers/${id}`, { method: 'DELETE' }),
  updateCustomerOrderStatus: (id, statusOrPayload) => {
    const body =
      typeof statusOrPayload === 'object' && statusOrPayload !== null
        ? statusOrPayload
        : { status: statusOrPayload };
    return apiRequest(`/api/customer/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  },

  // Security Operations
  securityScanQr: (stickerId) =>
    apiRequest(`/api/security/scan/${encodeURIComponent(stickerId)}`),
  securitySearchVehicle: (regNumber) =>
    apiRequest(`/api/security/vehicle/${encodeURIComponent(regNumber)}`),

  // Calls (Exotel)
  initiateExotelCall: (sticker_id, target_type) =>
    apiRequest('/api/calls/exotel', {
      method: 'POST',
      body: JSON.stringify({ sticker_id, target_type }),
    }),
  getCallStatus: (callSid) => apiRequest(`/api/calls/${encodeURIComponent(callSid)}/status`),
  getCallLogs: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/api/calls/logs${qs ? `?${qs}` : ''}`);
  },

  // SOS Alerts
  createSos: (payload) =>
    apiRequest('/api/sos', { method: 'POST', body: JSON.stringify(payload) }),
  getSosAlerts: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return apiRequest(`/api/sos${qs ? `?${qs}` : ''}`);
  },
  updateSosStatus: (id, status) =>
    apiRequest(`/api/sos/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // Admin & RBAC
  getPermissions: () => apiRequest('/api/admin/permissions'),
  getRoles: () => apiRequest('/api/admin/roles'),
  createRole: (payload) =>
    apiRequest('/api/admin/roles', { method: 'POST', body: JSON.stringify(payload) }),
  updateRolePermissions: (id, payload) =>
    apiRequest(`/api/admin/roles/${id}/permissions`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getUsers: () => apiRequest('/api/admin/users'),
  createUser: (payload) =>
    apiRequest('/api/admin/users', { method: 'POST', body: JSON.stringify(payload) }),
  updateUser: (id, payload) =>
    apiRequest(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  updateUserEmergencyStations: (id, emergency_stations) =>
    apiRequest(`/api/admin/users/${id}/emergency-stations`, {
      method: 'PUT',
      body: JSON.stringify({ emergency_stations }),
    }),
  adminChangeUserPassword: (id, new_password) =>
    apiRequest(`/api/admin/users/${id}/change-password`, {
      method: 'POST',
      body: JSON.stringify({ new_password }),
    }),
  getAuditLogs: () => apiRequest('/api/admin/audit-logs'),
  getWebsiteOrdersSettings: () => apiRequest('/api/settings/website-orders'),
  updateWebsiteOrdersSettings: (payload) =>
    apiRequest('/api/settings/website-orders', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};
