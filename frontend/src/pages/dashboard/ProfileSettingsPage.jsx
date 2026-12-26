import React, { useState } from "react";
import { Wallet, Save, ShieldCheck } from "lucide-react";
import { userService } from "../../services/otherServices";
import { useAuth } from "../../context/AuthContext";
import { useWeb3 } from "../../context/Web3Context";
import { useToast } from "../../context/ToastContext";
import { getErrorMessage, shortenAddress } from "../../utils/format";

export function ProfileSettingsPage() {
  const { user, updateLocalUser } = useAuth();
  const { account, isConnected, isCorrectNetwork, connectWallet, switchToTargetNetwork } = useWeb3();
  const toast = useToast();

  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    location: user?.location || "",
    bio: user?.bio || "",
    walletAddress: user?.walletAddress || "",
    emailNotifications: user?.emailNotifications !== false,
  });
  const [saving, setSaving] = useState(false);

  const handleLinkMetaMask = async () => {
    try {
      const addr = isConnected ? account : await connectWallet();
      if (!isCorrectNetwork) await switchToTargetNetwork();
      setForm((prev) => ({ ...prev, walletAddress: addr }));
      const res = await userService.updateProfile({ ...form, walletAddress: addr });
      updateLocalUser(res.user);
      toast.success(`MetaMask wallet linked: ${shortenAddress(addr)}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await userService.updateProfile(form);
      updateLocalUser(res.user);
      toast.success("Profile settings saved.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Profile & Wallet Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Update your contact preferences and linked Ethereum wallet address.
        </p>
      </div>

      {/* Wallet Status Card */}
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4" /> MetaMask Connection
          </p>
          <p className="font-mono text-sm text-slate-800 dark:text-slate-200">
            {isConnected ? account : "Not connected"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isConnected
              ? isCorrectNetwork
                ? "Network: Ethereum Sepolia Testnet"
                : "Wrong network — switch to Sepolia"
              : "Connect MetaMask to register items on-chain"}
          </p>
        </div>
        <button onClick={handleLinkMetaMask} className="btn-primary text-xs">
          <Wallet className="h-4 w-4" />
          {isConnected ? "Link Connected Wallet" : "Connect & Link Wallet"}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="glass-card p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Full Name
          </label>
          <input
            required
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="input-field"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Email (Read-only)
            </label>
            <input disabled type="email" value={user?.email || ""} className="input-field opacity-70" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Phone (Private)
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+1 555 000 0000"
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            City / Campus Location
          </label>
          <input
            type="text"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="e.g., Austin, TX"
            className="input-field"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Linked Wallet Address
          </label>
          <input
            type="text"
            value={form.walletAddress}
            onChange={(e) => setForm({ ...form, walletAddress: e.target.value })}
            placeholder="0x..."
            className="input-field font-mono text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Bio
          </label>
          <textarea
            rows={2}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="input-field resize-none"
          />
        </div>

        <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={form.emailNotifications}
            onChange={(e) => setForm({ ...form, emailNotifications: e.target.checked })}
            className="rounded border-slate-400 text-emerald-500"
          />
          Receive email notifications for recovery requests and updates
        </label>

        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </div>
  );
}
