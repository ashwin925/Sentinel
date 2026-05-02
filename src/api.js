const API_BASE = import.meta.env.VITE_API_BASE || '/api';

class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });

  const text = await response.text();
  const contentType = response.headers.get('content-type') || '';
  const looksLikeJson = contentType.includes('application/json') || text.trim().startsWith('{') || text.trim().startsWith('[');
  const body = text && looksLikeJson ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new ApiError(body?.error || `Request failed with status ${response.status}`, response.status, body?.issues || body);
  }

  if (text && !looksLikeJson) {
    throw new ApiError(
      'The API returned a web page instead of JSON. Check that the backend or Vercel API routes are deployed.',
      response.status,
      text.slice(0, 180)
    );
  }

  return body;
}

export const api = {
  getTenants: () => request('/tenants'),
  getOverview: (tenantId) => request(`/overview/${tenantId}`),
  createInventory: (payload) => request('/inventory', { method: 'POST', body: JSON.stringify(payload) }),
  updateInventory: (id, payload) => request(`/inventory/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  adjustInventory: (payload) => request('/inventory/adjust', { method: 'POST', body: JSON.stringify(payload) }),
  createShipment: (payload) => request('/shipments', { method: 'POST', body: JSON.stringify(payload) }),
  updateShipmentStatus: (id, status) => request(`/shipments/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  createOrder: (payload) => request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  updateOrderStatus: (id, status) => request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  createSupplier: (payload) => request('/suppliers', { method: 'POST', body: JSON.stringify(payload) }),
  updateSupplier: (id, payload) => request(`/suppliers/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  updateFacilityStatus: (id, status) => request(`/facilities/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  runReplenishment: (tenantId) => request('/orchestrate/replenishment', { method: 'POST', body: JSON.stringify({ tenantId }) }),
  simulateDemand: (tenantId) => request('/simulate/demand', { method: 'POST', body: JSON.stringify({ tenantId }) })
};

export { ApiError };
