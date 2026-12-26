import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  QrCode,
  Search,
  Lock,
  ArrowRight,
  CheckCircle2,
  Blocks,
  MessageSquare,
} from "lucide-react";
import { itemService } from "../services/itemService";
import { ItemCard } from "../components/items/ItemCard";

export function HomePage() {
  const [recentItems, setRecentItems] = useState([]);

  useEffect(() => {
    itemService
      .getItems({ limit: 6, sort: "newest" })
      .then((res) => setRecentItems(res.items || []))
      .catch(() => {});
  }, []);

  const features = [
    {
      icon: Blocks,
      title: "On-Chain Ownership Proof",
      desc: "Register cryptographic item hashes on Ethereum Sepolia via MetaMask. Tamper-resistant, verifiable, and zero personal data on-chain.",
    },
    {
      icon: QrCode,
      title: "Privacy-First QR Tags",
      desc: "Every registered item receives a unique QR code linking to a safe public recovery page — serial numbers and private contact stay hidden.",
    },
    {
      icon: MessageSquare,
      title: "Secure Recovery Workflow",
      desc: "Finders submit recovery reports, owners verify proof, coordinate via private in-app messaging, and confirm return on-chain.",
    },
    {
      icon: Lock,
      title: "Role-Based Security",
      desc: "Protected by bcrypt password hashing, JWT authentication, email verification, server-side transaction checks, and admin moderation.",
    },
  ];

  const steps = [
    { num: "01", title: "Report or Register", desc: "Upload item photos, details, and generate a unique LostLink ID & QR code." },
    { num: "02", title: "Verify on Sepolia", desc: "Connect MetaMask to store the item hash on the LostLinkRegistry smart contract." },
    { num: "03", title: "Find & Communicate", desc: "Finders scan the QR tag or search listings and send a private recovery request." },
    { num: "04", title: "Confirm Return", desc: "Verify proof, recover your belonging safely, and mark the status Recovered on-chain." },
  ];

  return (
    <div className="mesh-bg">
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-24">
        <div className="text-center max-w-4xl mx-auto space-y-6 animate-slide-up">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Decentralized Web3 Lost & Found • Ethereum Sepolia
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.1]">
            Find it. Verify it.{" "}
            <span className="gradient-text">Return it.</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
            LostLink pairs QR-powered recovery with immutable Ethereum smart contracts
            so owners can prove ownership cryptographically and safely reunite with
            lost belongings — without exposing personal data on-chain.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/report?type=lost" className="btn-primary px-6 py-3">
              Report Lost Item <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/report?type=found" className="btn-secondary px-6 py-3">
              Report Found Item
            </Link>
            <Link to="/items" className="btn-secondary px-6 py-3">
              <Search className="h-4 w-4" /> Browse Listings
            </Link>
          </div>

          <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto">
            {[
              { label: "Smart Contract", value: "Solidity 0.8.24" },
              { label: "Network", value: "Sepolia Testnet" },
              { label: "On-Chain PII", value: "Zero" },
              { label: "Recovery Flow", value: "QR + Verified" },
            ].map((stat) => (
              <div key={stat.label} className="glass-card p-3.5 text-center">
                <p className="text-sm sm:text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                  {stat.value}
                </p>
                <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-0.5">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            How LostLink Works
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Four transparent steps from registration to verified return.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((step) => (
            <div key={step.num} className="glass-card p-6 relative overflow-hidden">
              <span className="text-4xl font-black text-emerald-500/15 absolute top-3 right-4 select-none">
                {step.num}
              </span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-green-600 text-xs font-bold text-white mb-4">
                {step.num}
              </span>
              <h3 className="font-bold text-slate-900 dark:text-white mb-1.5">
                {step.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {features.map((feat) => (
            <div key={feat.title} className="glass-panel p-6 flex gap-4">
              <div className="h-12 w-12 shrink-0 rounded-xl bg-gradient-to-br from-emerald-200/60 to-green-200/60 border border-emerald-500/30 flex items-center justify-center text-emerald-500 dark:text-emerald-400">
                <feat.icon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {feat.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Listings */}
      {recentItems.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center justify-between mb-6 gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Recent Community Reports
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Latest lost, found, and registered items across LostLink.
              </p>
            </div>
            <Link to="/items" className="btn-secondary text-xs shrink-0">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {recentItems.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 pb-6">
        <div className="glass-panel p-8 sm:p-12 text-center bg-gradient-to-br from-emerald-100/80 via-green-50/80 to-white dark:from-emerald-950/60 dark:via-navy-900 dark:to-navy-900">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Protect Your Valuables Before They Go Missing
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
            Register laptops, wallets, keys, and gear on Ethereum Sepolia and generate
            scannable QR tags in under a minute.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn-primary px-6 py-3">
              Get Started Free
            </Link>
            <Link to="/verify" className="btn-secondary px-6 py-3">
              Verify an Item ID
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
