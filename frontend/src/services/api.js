import axios from "axios";
import { env } from "../config/env";

const api = axios.create({
  baseURL: env.apiUrl,
  timeout: 65000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("lostlink_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const url = error.config?.url || "";
      if (!url.includes("/auth/login") && !url.includes("/auth/register")) {
        localStorage.removeItem("lostlink_token");
        localStorage.removeItem("lostlink_user");
        window.dispatchEvent(new Event("lostlink:unauthorized"));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
