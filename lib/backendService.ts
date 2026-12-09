import { api, publicApi, isValidObjectId } from './api';

// Helper to unwrap standard `{ data: ... }` or direct backend payloads cleanly
export function unwrap<T = any>(res: any): T {
  const payload = res?.data;
  if (payload && typeof payload === 'object' && 'data' in payload && payload.data !== undefined) {
    return payload.data as T;
  }
  return payload as T;
}

function cleanOutletId(id?: string): string | undefined {
  return isValidObjectId(id) ? id!.trim() : undefined;
}

async function resolveOutletId(preferredId?: string): Promise<string | undefined> {
  if (isValidObjectId(preferredId)) return preferredId!.trim();
  try {
    const res = await api.get('/identity/outlets');
    const data = unwrap(res);
    const list: any[] = Array.isArray(data) ? data : data?.outlets || data?.items || [];
    const first = list.find((o: any) => isValidObjectId(o?._id || o?.id));
    return first ? (first._id || first.id) : undefined;
  } catch {
    return undefined;
  }
}

export const backendService = {
  // ========================
  // 1. AUTH & PLATFORM REALMS
  // ========================
  async platformLogin(email: string, password: string) {
    const res = await api.post('/platform/auth/login', { email, password });
    return res.data;
  },

  async login(payload: { email?: string; phone?: string; password: string }) {
    const res = await api.post('/auth/login', payload);
    return res.data;
  },

  async registerDisabledCheck(payload: any) {
    const res = await api.post('/auth/register', payload);
    return res.data;
  },

  async refresh(refreshToken: string) {
    const res = await api.post('/auth/refresh', { refreshToken });
    return res.data;
  },

  async getMe() {
    const res = await api.get('/auth/me');
    return unwrap(res);
  },

  async getCapabilities() {
    const res = await api.get('/identity/capabilities');
    return unwrap(res);
  },

  async logout() {
    const res = await api.post('/auth/logout');
    return res.data;
  },

  async logoutAll() {
    const res = await api.post('/auth/logout-all');
    return res.data;
  },

  async changePassword(payload: { currentPassword: string; newPassword: string }) {
    const res = await api.post('/auth/change-password', payload);
    return res.data;
  },

  async forgotPassword(payload: { email?: string; phone?: string }) {
    const res = await api.post('/auth/forgot-password', payload);
    return res.data;
  },

  async resetPassword(payload: { token: string; newPassword: string; email?: string }) {
    const res = await api.post('/auth/reset-password', payload);
    return res.data;
  },

  async toggleMfa(enabled: boolean) {
    const res = await api.patch('/auth/mfa', { enabled });
    return unwrap(res);
  },

  // Platform Console Tenants
  async getPlatformTenants() {
    const res = await api.get('/platform/console/tenants');
    return unwrap(res);
  },

  async createPlatformTenant(payload: {
    tenantName: string;
    businessType: 'restaurant';
    ownerName: string;
    ownerEmail: string;
    ownerPhone: string;
    ownerPassword: string;
    planId?: string;
    billingCycle?: string;
  }) {
    const res = await api.post('/platform/console/tenants', payload);
    return unwrap(res);
  },

  async updateTenantStatus(tenantId: string, status: 'active' | 'inactive' | 'suspended') {
    const res = await api.patch(`/platform/console/tenants/${tenantId}/status`, { status });
    return unwrap(res);
  },

  // ========================
  // 2. DASHBOARD & REPORTS
  // ========================
  async getDashboardOverview(outletId?: string) {
    const cleanId = cleanOutletId(outletId);
    const res = await api.get('/dashboard/overview', { params: cleanId ? { outletId: cleanId } : undefined });
    return unwrap(res);
  },

  async getSalesGstReport(params?: { outletId?: string; from?: string; to?: string }) {
    const cleanId = cleanOutletId(params?.outletId);
    const res = await api.get('/reports/sales-gst', {
      params: { ...params, outletId: cleanId },
    });
    return unwrap(res);
  },

  // ========================
  // 3. PROPERTIES, OUTLETS & DEVICES
  // ========================
  async getProperties() {
    const res = await api.get('/identity/properties');
    return unwrap(res);
  },
  async createProperty(data: any) {
    const res = await api.post('/identity/properties', data);
    return unwrap(res);
  },
  async updateProperty(id: string, data: any) {
    const res = await api.put(`/identity/properties/${id}`, data);
    return unwrap(res);
  },
  async deleteProperty(id: string) {
    const res = await api.delete(`/identity/properties/${id}`);
    return unwrap(res);
  },

  async getOutlets(propertyId?: string) {
    const res = await api.get('/identity/outlets', { params: propertyId ? { propertyId } : undefined });
    return unwrap(res);
  },
  async createOutlet(data: any) {
    const res = await api.post('/identity/outlets', data);
    return unwrap(res);
  },
  async updateOutlet(id: string, data: any) {
    const res = await api.put(`/identity/outlets/${id}`, data);
    return unwrap(res);
  },
  async deleteOutlet(id: string) {
    const res = await api.delete(`/identity/outlets/${id}`);
    return unwrap(res);
  },

  async getDevices() {
    const res = await api.get('/identity/devices');
    return unwrap(res);
  },
  async createDevice(data: any) {
    const res = await api.post('/identity/devices', data);
    return unwrap(res);
  },
  async updateDevice(id: string, data: any) {
    const res = await api.put(`/identity/devices/${id}`, data);
    return unwrap(res);
  },
  async deleteDevice(id: string) {
    const res = await api.delete(`/identity/devices/${id}`);
    return unwrap(res);
  },

  // ========================
  // 4. STAFF, ROLES, LIMITS & OTP INVITES
  // ========================
  async getUsers(params?: { search?: string; role?: string; status?: string; outletId?: string; page?: number; limit?: number }) {
    const res = await api.get('/users', {
      params: params ? { ...params, outletId: cleanOutletId(params.outletId) } : undefined,
    });
    return unwrap(res);
  },
  async createUser(data: any) {
    const outletId = await resolveOutletId(data?.outletId);
    const payload = { ...data };
    if (outletId) payload.outletId = outletId;
    else delete payload.outletId;
    const res = await api.post('/users', payload);
    return unwrap(res);
  },
  async updateUser(id: string, data: any) {
    const res = await api.put(`/users/${id}`, data);
    return unwrap(res);
  },
  async updateUserStatus(id: string, status: string) {
    const res = await api.patch(`/users/${id}/status`, { status });
    return unwrap(res);
  },
  async deleteUser(id: string) {
    const res = await api.delete(`/users/${id}`);
    return unwrap(res);
  },

  async getRoles() {
    const res = await api.get('/identity/roles');
    return unwrap(res);
  },
  async getCustomRoles() {
    const res = await api.get('/identity/custom-roles');
    return unwrap(res);
  },
  async createCustomRole(data: any) {
    const res = await api.post('/identity/custom-roles', data);
    return unwrap(res);
  },
  async updateCustomRole(id: string, data: any) {
    const res = await api.put(`/identity/custom-roles/${id}`, data);
    return unwrap(res);
  },
  async deleteCustomRole(id: string) {
    const res = await api.delete(`/identity/custom-roles/${id}`);
    return unwrap(res);
  },
  async getRoleAssignments() {
    const res = await api.get('/identity/role-assignments');
    return unwrap(res);
  },
  async createRoleAssignment(data: any) {
    const res = await api.post('/identity/role-assignments', data);
    return unwrap(res);
  },
  async getPermissionLimits() {
    const res = await api.get('/identity/permission-limits');
    return unwrap(res);
  },
  async updatePermissionLimits(data: any) {
    const res = await api.put('/identity/permission-limits', data);
    return unwrap(res);
  },
  async getApprovalRules() {
    const res = await api.get('/identity/approval-rules');
    return unwrap(res);
  },
  async updateApprovalRule(id: string, data: any) {
    const res = await api.put(`/identity/approval-rules/${id}`, data);
    return unwrap(res);
  },

  async createStaffInvite(payload: {
    name: string;
    phone: string;
    email?: string;
    role: string;
    propertyId?: string;
    outletId?: string;
    limits?: any;
  }) {
    const outletId = await resolveOutletId(payload.outletId);
    const body: any = { ...payload };
    if (outletId) body.outletId = outletId;
    else delete body.outletId;
    if (!isValidObjectId(body.propertyId)) delete body.propertyId;
    const res = await api.post('/staff/invites', body);
    return unwrap(res);
  },
  async verifyStaffInviteOtp(payload: { inviteId?: string; phone?: string; otp: string; password: string }) {
    const res = await publicApi.post('/staff/invites/verify-otp', payload);
    return unwrap(res);
  },

  // ========================
  // 5. MENU & INVENTORY
  // ========================
  async getMenu(params?: { outletId?: string; search?: string }) {
    const res = await api.get('/menu', {
      params: params ? { ...params, outletId: cleanOutletId(params.outletId) } : undefined,
    });
    return unwrap(res);
  },
  async createMenuItem(data: {
    outletId?: string;
    propertyId?: string;
    name: string;
    category: string;
    price: number;
    gstRate: number;
    prepTimeMinutes: number;
    isVeg: boolean;
    isAvailable: boolean;
    description?: string;
    image?: string;
    imageFile?: File | null;
  }) {
    const outletId = await resolveOutletId(data.outletId);
    if (data.imageFile) {
      const form = new FormData();
      if (outletId) form.append('outletId', outletId);
      if (isValidObjectId(data.propertyId)) form.append('propertyId', data.propertyId!);
      form.append('name', data.name);
      form.append('category', data.category);
      form.append('description', data.description || '');
      form.append('price', String(data.price));
      form.append('gstRate', String(data.gstRate));
      form.append('prepTimeMinutes', String(data.prepTimeMinutes));
      form.append('isVeg', String(data.isVeg));
      form.append('isAvailable', String(data.isAvailable));
      form.append('image', data.imageFile);
      const res = await api.post('/menu', form);
      return unwrap(res);
    }

    const body: any = {
      name: data.name,
      category: data.category,
      price: data.price,
      gstRate: data.gstRate,
      prepTimeMinutes: data.prepTimeMinutes,
      isVeg: data.isVeg,
      isAvailable: data.isAvailable,
      description: data.description,
    };
    if (data.image) body.image = data.image;
    if (outletId) body.outletId = outletId;
    if (isValidObjectId(data.propertyId)) body.propertyId = data.propertyId;
    const res = await api.post('/menu', body);
    return unwrap(res);
  },
  async updateMenuItem(id: string, data: any) {
    if (data?.imageFile instanceof File) {
      const form = new FormData();
      Object.entries(data).forEach(([k, v]) => {
        if (k === 'imageFile' || v === undefined || v === null) return;
        form.append(k, String(v));
      });
      form.append('image', data.imageFile);
      const res = await api.put(`/menu/${id}`, form);
      return unwrap(res);
    }
    const { imageFile: _ignored, ...rest } = data || {};
    const res = await api.put(`/menu/${id}`, rest);
    return unwrap(res);
  },
  async deleteMenuItem(id: string) {
    const res = await api.delete(`/menu/${id}`);
    return unwrap(res);
  },

  async getInventory(outletId?: string) {
    const cleanId = cleanOutletId(outletId);
    const res = await api.get('/inventory', { params: cleanId ? { outletId: cleanId } : undefined });
    return unwrap(res);
  },
  async getLowStockInventory(outletId?: string) {
    const cleanId = cleanOutletId(outletId);
    const res = await api.get('/inventory/low-stock', { params: cleanId ? { outletId: cleanId } : undefined });
    return unwrap(res);
  },
  async createInventoryItem(data: any) {
    const outletId = await resolveOutletId(data?.outletId);
    const body = { ...data };
    if (outletId) body.outletId = outletId;
    else delete body.outletId;
    const res = await api.post('/inventory', body);
    return unwrap(res);
  },
  async updateInventoryItem(id: string, data: any) {
    const res = await api.put(`/inventory/${id}`, data);
    return unwrap(res);
  },
  async adjustInventory(id: string, delta: number, reason: string) {
    const res = await api.patch(`/inventory/${id}/adjust`, { delta, reason });
    return unwrap(res);
  },
  async deleteInventoryItem(id: string) {
    const res = await api.delete(`/inventory/${id}`);
    return unwrap(res);
  },

  // ========================
  // 6. TABLES & QR SCANNERS
  // ========================
  async getTables(params?: { outletId?: string; status?: string }) {
    const res = await api.get('/tables', {
      params: params ? { ...params, outletId: cleanOutletId(params.outletId) } : undefined,
    });
    return unwrap(res);
  },
  async createTable(data: { outletId?: string; tableNumber: string; name?: string; area?: string; capacity?: number }) {
    const outletId = await resolveOutletId(data.outletId);
    const body: any = { ...data };
    if (outletId) body.outletId = outletId;
    else delete body.outletId;
    const res = await api.post('/tables', body);
    return unwrap(res);
  },
  async updateTable(id: string, data: any) {
    const res = await api.put(`/tables/${id}`, data);
    return unwrap(res);
  },
  async deleteTable(id: string) {
    const res = await api.delete(`/tables/${id}`);
    return unwrap(res);
  },
  async regenerateTableQr(id: string) {
    const res = await api.patch(`/tables/${id}/regenerate-qr`);
    return unwrap(res);
  },

  // ========================
  // 7. ORDERS, KITCHEN TIMER & READY ALARMS
  // ========================
  async createOrder(data: {
    tableId?: string;
    outletId?: string;
    orderType: 'dine_in' | 'takeaway' | 'delivery' | 'counter' | string;
    items: Array<{ menuItemId: string; quantity: number; notes?: string }>;
    sendToKitchen?: boolean;
    customerName?: string;
    customerPhone?: string;
  }) {
    const outletId = await resolveOutletId(data.outletId);
    const body: any = { ...data };
    if (outletId) body.outletId = outletId;
    else delete body.outletId;
    if (!isValidObjectId(body.tableId)) delete body.tableId;
    const res = await api.post('/orders', body);
    return unwrap(res);
  },
  async getOrders(params?: { outletId?: string; tableId?: string; status?: string }) {
    const res = await api.get('/orders', {
      params: params ? { ...params, outletId: cleanOutletId(params.outletId) } : undefined,
    });
    return unwrap(res);
  },
  async getKitchenQueue(outletId?: string) {
    const cleanId = cleanOutletId(outletId);
    const res = await api.get('/kitchen/queue', { params: cleanId ? { outletId: cleanId } : undefined });
    return unwrap(res);
  },
  async startKitchenOrder(orderId: string, prepTimeMinutes?: number) {
    const res = await api.patch(`/orders/${orderId}/kitchen-start`, prepTimeMinutes ? { prepTimeMinutes } : {});
    return unwrap(res);
  },
  async markOrderReady(orderId: string) {
    const res = await api.patch(`/orders/${orderId}/ready`);
    return unwrap(res);
  },
  async getKitchenAlarms(outletId?: string) {
    const cleanId = cleanOutletId(outletId);
    const res = await api.get('/kitchen/alarms', { params: cleanId ? { outletId: cleanId } : undefined });
    return unwrap(res);
  },
  async acknowledgeKitchenAlarm(alarmId: string, markServed: boolean) {
    const res = await api.patch(`/kitchen/alarms/${alarmId}/acknowledge`, { markServed });
    return unwrap(res);
  },

  // ========================
  // 8. PUBLIC CUSTOMER TABLE QR FLOW
  // ========================
  async getPublicTable(qrToken: string) {
    const res = await publicApi.get(`/public/tables/${encodeURIComponent(qrToken)}`);
    return unwrap(res);
  },
  async createPublicTableOrder(
    qrToken: string,
    payload: { customerName: string; customerPhone?: string; items: Array<{ menuItemId: string; quantity: number; notes?: string }> }
  ) {
    const res = await publicApi.post(`/public/tables/${encodeURIComponent(qrToken)}/orders`, payload);
    return unwrap(res);
  },
  async getPublicTableBill(qrToken: string) {
    const res = await publicApi.get(`/public/tables/${encodeURIComponent(qrToken)}/bill`);
    return unwrap(res);
  },
  async payPublicTableBill(
    qrToken: string,
    payload:
      | { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
      | { method: 'upi' | string; transactionRef: string }
  ) {
    const res = await publicApi.post(`/public/tables/${encodeURIComponent(qrToken)}/pay`, payload);
    return unwrap(res);
  },

  // ========================
  // 9. BILLS, PAYMENTS, APPROVALS, NOTIFICATIONS, SETTINGS & AUDIT
  // ========================
  async getBills(params?: { outletId?: string; status?: string }) {
    const res = await api.get('/bills', {
      params: params ? { ...params, outletId: cleanOutletId(params.outletId) } : undefined,
    });
    return unwrap(res);
  },
  async getBillById(id: string) {
    const res = await api.get(`/bills/${id}`);
    return unwrap(res);
  },
  async createBill(data: { orderId: string; discount?: number; gstRate?: number; isInterState?: boolean; customerGstin?: string }) {
    const res = await api.post('/bills', data);
    return unwrap(res);
  },

  async getPayments(params?: { outletId?: string; billId?: string }) {
    const res = await api.get('/payments', {
      params: params ? { ...params, outletId: cleanOutletId(params.outletId) } : undefined,
    });
    return unwrap(res);
  },
  async createPayment(data: { billId: string; amount: number; method: string; transactionRef?: string }) {
    const res = await api.post('/payments', data);
    return unwrap(res);
  },

  async getApprovals() {
    const res = await api.get('/approvals');
    return unwrap(res);
  },
  async createApproval(data: any) {
    const res = await api.post('/approvals', data);
    return unwrap(res);
  },
  async reviewApproval(id: string, decision: 'approved' | 'rejected', reviewNote: string) {
    const res = await api.patch(`/approvals/${id}/review`, { decision, reviewNote });
    return unwrap(res);
  },

  async getNotifications() {
    const res = await api.get('/notifications');
    return unwrap(res);
  },
  async markNotificationRead(id: string) {
    const res = await api.patch(`/notifications/${id}/read`);
    return unwrap(res);
  },

  async getIntegrations() {
    const res = await api.get('/integrations');
    return unwrap(res);
  },
  async updateIntegrations(data: any) {
    const res = await api.put('/integrations', data);
    return unwrap(res);
  },

  async getPlans() {
    const res = await api.get('/plans');
    return unwrap(res);
  },
  async getSubscriptions() {
    const res = await api.get('/subscriptions');
    return unwrap(res);
  },
  async createSubscription(data: any) {
    const res = await api.post('/subscriptions', data);
    return unwrap(res);
  },
  async cancelSubscription(id: string) {
    const res = await api.patch(`/subscriptions/${id}/cancel`);
    return unwrap(res);
  },

  async getSettings() {
    const res = await api.get('/settings');
    return unwrap(res);
  },
  async updateSettings(data: any) {
    const res = await api.put('/settings', data);
    return unwrap(res);
  },

  async getAuditLogs() {
    const res = await api.get('/audit');
    return unwrap(res);
  },
  async getIdentitySessions() {
    const res = await api.get('/identity/sessions');
    return unwrap(res);
  },
  async getSecurityEvents() {
    const res = await api.get('/identity/security-events');
    return unwrap(res);
  },
  async getConsentGrants() {
    const res = await api.get('/identity/consent-grants');
    return unwrap(res);
  },
  async createConsentGrant(data: any) {
    const res = await api.post('/identity/consent-grants', data);
    return unwrap(res);
  },

  // ========================
  // 10. REAL-TIME SUPPORT CHAT
  // ========================
  async getChatMessages(params?: { limit?: number; before?: string }) {
    const res = await api.get('/chat/messages', { params });
    return res.data;
  },
};
