import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authService } from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("lostlink_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("lostlink_token") || "");
  const [loading, setLoading] = useState(true);

  const persistAuth = useCallback((newToken, newUser) => {
    if (newToken) {
      localStorage.setItem("lostlink_token", newToken);
      setToken(newToken);
    }
    if (newUser) {
      localStorage.setItem("lostlink_user", JSON.stringify(newUser));
      setUser(newUser);
    }
  }, []);

  const clearAuth = useCallback(() => {
    localStorage.removeItem("lostlink_token");
    localStorage.removeItem("lostlink_user");
    setToken("");
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem("lostlink_token")) {
      setLoading(false);
      return;
    }
    try {
      const data = await authService.me();
      persistAuth(localStorage.getItem("lostlink_token"), data.user);
    } catch {
      clearAuth();
    } finally {
      setLoading(false);
    }
  }, [persistAuth, clearAuth]);

  useEffect(() => {
    refreshUser();
    const onUnauthorized = () => clearAuth();
    window.addEventListener("lostlink:unauthorized", onUnauthorized);
    return () => window.removeEventListener("lostlink:unauthorized", onUnauthorized);
  }, [refreshUser, clearAuth]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    persistAuth(data.token, data.user);
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    persistAuth(data.token, data.user);
    return data;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore error on logout
    } finally {
      clearAuth();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === "admin",
        login,
        register,
        logout,
        refreshUser,
        updateLocalUser: (nextUser) => persistAuth(token, nextUser),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
