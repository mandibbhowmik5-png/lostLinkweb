import api from "./api";

export const itemService = {
  getCategories: () => api.get("/items/categories").then((r) => r.data),
  getItems: (params = {}) => api.get("/items", { params }).then((r) => r.data),
  getItemById: (id) => api.get(`/items/${id}`).then((r) => r.data),
  getPublicItem: (itemId) => api.get(`/items/public/${encodeURIComponent(itemId)}`).then((r) => r.data),
  getQrCode: (id) => api.get(`/items/${id}/qrcode`).then((r) => r.data),
  createLost: (formData) =>
    api.post("/items/lost", formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data),
  createFound: (formData) =>
    api.post("/items/found", formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data),
  createRegistered: (formData) =>
    api.post("/items/register", formData, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data),
  updateItem: (id, data) => api.put(`/items/${id}`, data).then((r) => r.data),
  deleteItem: (id) => api.delete(`/items/${id}`).then((r) => r.data),
  recordBlockchainTx: (id, payload) =>
    api.post(`/items/${id}/blockchain`, payload).then((r) => r.data),
};
