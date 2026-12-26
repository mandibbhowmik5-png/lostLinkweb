import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Wallet,
  Sun,
  Moon,
  Menu,
  X,
  LayoutDashboard,
  Shield,
  LogOut,
  QrCode,
  Search,
  PlusCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useWeb3 } from "../../context/Web3Context";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import { shortenAddress, getErrorMessage } from "../../utils/format";

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { account, connecting, isConnected, isCorrectNetwork, connectWallet, switchToTargetNetwork } = useWeb3();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleWalletClick = async () => {
    try {
      if (!isConnected) {
        const addr = await connectWallet();
        toast.success(`Wallet connected: ${shortenAddress(addr)}`);
      } else if (!isCorrectNetwork) {
        await switchToTargetNetwork();
        toast.success("Switched to Ethereum Sepolia testnet.");
      } else {
        toast.info(`Connected: ${shortenAddress(account)} (Sepolia)`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    toast.info("You have been logged out.");
    navigate("/");
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors px-2 py-1 rounded-lg ${
      isActive
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-300"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-emerald-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-navy-950/80 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-lg shadow-emerald-500/25">
            <ShieldCheck className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              Lost<span className="text-emerald-600 dark:text-emerald-400">Link</span>
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-5">
          <NavLink to="/items" className={navLinkClass}>
            Browse Items
          </NavLink>
          <NavLink to="/report" className={navLinkClass}>
            Report Item
          </NavLink>
          <NavLink to="/scan" className={navLinkClass}>
            Scan QR
          </NavLink>
          <NavLink to="/verify" className={navLinkClass}>
            Verify On-Chain
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-navy-900/80 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-emerald-500/50 transition"
            aria-label="Toggle color theme"
          >
            {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            onClick={handleWalletClick}
            disabled={connecting}
            className={`hidden sm:inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              isConnected
                ? isCorrectNetwork
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            {connecting
              ? "Connecting..."
              : isConnected
              ? isCorrectNetwork
                ? shortenAddress(account)
                : "Switch to Sepolia"
              : "Connect Wallet"}
          </button>

          {isAuthenticated ? (
            <div className="hidden md:flex items-center gap-2">
              <Link
                to="/dashboard/profile"
                className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-navy-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500/40 transition"
              >
                <span className="h-6 w-6 rounded-full bg-gradient-to-br from-emerald-500 to-green-600 text-white flex items-center justify-center font-bold text-[11px]">
                  {user?.name?.charAt(0)?.toUpperCase() || "U"}
                </span>
                <span className="max-w-[90px] truncate">{user?.name}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500 hover:text-rose-500 hover:border-rose-500/40 transition"
                aria-label="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link to="/login" className="btn-secondary py-2 px-4 text-xs">
                Log In
              </Link>
              <Link to="/register" className="btn-primary py-2 px-4 text-xs">
                Sign Up
              </Link>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="lg:hidden h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-950 px-4 py-4 space-y-2 animate-fade-in">
          <Link to="/items" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-100 dark:hover:bg-navy-900">
            <Search className="h-4 w-4 text-emerald-500" /> Browse Items
          </Link>
          <Link to="/report" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-100 dark:hover:bg-navy-900">
            <PlusCircle className="h-4 w-4 text-emerald-500" /> Report Item
          </Link>
          <Link to="/scan" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-100 dark:hover:bg-navy-900">
            <QrCode className="h-4 w-4 text-emerald-500" /> Scan QR Code
          </Link>
          <Link to="/verify" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-100 dark:hover:bg-navy-900">
            <ShieldCheck className="h-4 w-4 text-emerald-500" /> Verify On-Chain
          </Link>
          {isAuthenticated && (
            <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-100 dark:hover:bg-navy-900">
              <LayoutDashboard className="h-4 w-4 text-emerald-500" /> User Dashboard
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-100 dark:hover:bg-navy-900">
              <Shield className="h-4 w-4 text-emerald-500" /> Admin Dashboard
            </Link>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
            <button onClick={handleWalletClick} className="btn-secondary w-full text-xs">
              <Wallet className="h-4 w-4" />
              {isConnected ? shortenAddress(account) : "Connect MetaMask"}
            </button>
            {isAuthenticated ? (
              <button onClick={handleLogout} className="btn-secondary w-full text-xs text-rose-500">
                <LogOut className="h-4 w-4" /> Log Out ({user?.name})
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary text-xs">
                  Log In
                </Link>
                <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary text-xs">
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
