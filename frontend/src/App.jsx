import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { AuthProvider } from "./context/AuthContext";
import { Web3Provider } from "./context/Web3Context";

import { Navbar } from "./components/layout/Navbar";
import { Footer } from "./components/layout/Footer";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { ProtectedRoute } from "./components/layout/ProtectedRoute";

import { HomePage } from "./pages/HomePage";
import { ItemsListPage } from "./pages/ItemsListPage";
import { ItemDetailPage } from "./pages/ItemDetailPage";
import { PublicRecoveryPage } from "./pages/PublicRecoveryPage";
import { QrScannerPage } from "./pages/QrScannerPage";
import { ReportItemPage } from "./pages/ReportItemPage";
import { VerifyBlockchainPage } from "./pages/VerifyBlockchainPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { VerifyEmailPage } from "./pages/VerifyEmailPage";
import { NotFoundPage } from "./pages/NotFoundPage";

import { DashboardOverviewPage } from "./pages/dashboard/DashboardOverviewPage";
import { MyItemsPage } from "./pages/dashboard/MyItemsPage";
import { RecoveryRequestsPage } from "./pages/dashboard/RecoveryRequestsPage";
import { MessagesPage } from "./pages/dashboard/MessagesPage";
import { TransactionsPage } from "./pages/dashboard/TransactionsPage";
import { ProfileSettingsPage } from "./pages/dashboard/ProfileSettingsPage";

import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { AdminUsersPage } from "./pages/admin/AdminUsersPage";
import { AdminReportsPage } from "./pages/admin/AdminReportsPage";
import { AdminCategoriesPage } from "./pages/admin/AdminCategoriesPage";

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <Web3Provider>
            <BrowserRouter>
              <div className="min-h-screen flex flex-col bg-gradient-to-br from-white via-emerald-50/60 to-green-100/50 text-slate-900 dark:bg-navy-950 dark:bg-none dark:text-slate-100 transition-colors duration-200">
                <Navbar />
                <div className="flex-1">
                  <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<HomePage />} />
                    <Route path="/items" element={<ItemsListPage />} />
                    <Route path="/items/:id" element={<ItemDetailPage />} />
                    <Route path="/recover/:itemId" element={<PublicRecoveryPage />} />
                    <Route path="/scan" element={<QrScannerPage />} />
                    <Route path="/report" element={<ReportItemPage />} />
                    <Route path="/verify" element={<VerifyBlockchainPage />} />

                    {/* Auth Routes */}
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
                    <Route path="/verify-email/:token" element={<VerifyEmailPage />} />

                    {/* User Dashboard */}
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute>
                          <DashboardLayout />
                        </ProtectedRoute>
                      }
                    >
                      <Route index element={<DashboardOverviewPage />} />
                      <Route path="items" element={<MyItemsPage />} />
                      <Route path="recovery" element={<RecoveryRequestsPage />} />
                      <Route path="messages" element={<MessagesPage />} />
                      <Route path="transactions" element={<TransactionsPage />} />
                      <Route path="profile" element={<ProfileSettingsPage />} />
                    </Route>

                    {/* Admin Dashboard */}
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute requireAdmin>
                          <DashboardLayout admin />
                        </ProtectedRoute>
                      }
                    >
                      <Route index element={<AdminDashboardPage />} />
                      <Route path="users" element={<AdminUsersPage />} />
                      <Route path="reports" element={<AdminReportsPage />} />
                      <Route path="categories" element={<AdminCategoriesPage />} />
                    </Route>

                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </div>
                <Footer />
              </div>
            </BrowserRouter>
          </Web3Provider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
