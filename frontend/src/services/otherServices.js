import api from "./api";

export const recoveryService = {
  createRequest: (payload) => api.post("/recovery/request", payload).then((r) => r.data),
  getRequests: (params = {}) => api.get("/recovery/requests", { params }).then((r) => r.data),
  approve: (id, payload = {}) => api.put(`/recovery/${id}/approve`, payload).then((r) => r.data),
  reject: (id, payload = {}) => api.put(`/recovery/${id}/reject`, payload).then((r) => r.data),
  complete: (id, payload = {}) => api.put(`/recovery/${id}/complete`, payload).then((r) => r.data),
};

export const messageService = {
  getConversations: () => api.get("/messages/conversations").then((r) => r.data),
  getThread: (itemId, otherUserId) =>
    api.get(`/messages/${itemId}/${otherUserId}`).then((r) => r.data),
  sendMessage: (payload) => api.post("/messages", payload).then((r) => r.data),
};

export const notificationService = {
  getAll: () => api.get("/notifications").then((r) => r.data),
  markRead: (id) => api.put(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.put("/notifications/read-all").then((r) => r.data),
};

export const userService = {
  getProfile: () => api.get("/users/profile").then((r) => r.data),
  updateProfile: (payload) => api.put("/users/profile", payload).then((r) => r.data),
  getTransactions: () => api.get("/users/transactions").then((r) => r.data),
};

export const adminService = {
  getDashboard: () => api.get("/admin/dashboard").then((r) => r.data),
  getUsers: (params = {}) => api.get("/admin/users", { params }).then((r) => r.data),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }).then((r) => r.data),
  updateUserStatus: (id, isActive) =>
    api.put(`/admin/users/${id}/status`, { isActive }).then((r) => r.data),
  getItems: (params = {}) => api.get("/admin/items", { params }).then((r) => r.data),
  moderateItem: (id, payload) => api.put(`/admin/items/${id}/moderate`, payload).then((r) => r.data),
  deleteItem: (id) => api.delete(`/admin/items/${id}`).then((r) => r.data),
  getCategories: () => api.get("/admin/categories").then((r) => r.data),
  createCategory: (payload) => api.post("/admin/categories", payload).then((r) => r.data),
  updateCategory: (id, payload) => api.put(`/admin/categories/${id}`, payload).then((r) => r.data),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`).then((r) => r.data),
};

export const blockchainApiService = {
  getStatus: () => api.get("/blockchain/status").then((r) => r.data),
  verifyItem: (itemId, expectedHash) =>
    api
      .get(`/blockchain/verify/${encodeURIComponent(itemId)}`, {
        params: expectedHash ? { expectedHash } : {},
      })
      .then((r) => r.data),
};
