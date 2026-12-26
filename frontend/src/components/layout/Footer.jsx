import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, ExternalLink } from "lucide-react";
import { env, isContractConfigured } from "../../config/env";

export function Footer() {
  return (
    <footer className="border-t border-emerald-200/80 dark:border-slate-800/80 bg-emerald-50/70 dark:bg-navy-950/90 mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="font-extrabold text-lg text-slate-900 dark:text-white leading-none">
                  Lost<span className="text-emerald-600 dark:text-emerald-400">Link</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Find it. Verify it. Return it.
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
              A decentralized Web3 Lost & Found platform using Ethereum Sepolia smart
              contracts for tamper-resistant ownership registration, QR-based recovery,
              and privacy-preserving verification.
            </p>
            {isContractConfigured && (
              <a
                href={`${env.explorerUrl}/address/${env.contractAddress}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Verified Registry Contract ({env.chainName}) <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Platform</h4>
            <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
              <li><Link to="/items?type=lost" className="hover:text-emerald-500 transition">Lost Items</Link></li>
              <li><Link to="/items?type=found" className="hover:text-emerald-500 transition">Found Items</Link></li>
              <li><Link to="/report" className="hover:text-emerald-500 transition">Report / Register</Link></li>
              <li><Link to="/scan" className="hover:text-emerald-500 transition">QR Scanner</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-3">Trust & Web3</h4>
            <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
              <li><Link to="/verify" className="hover:text-emerald-500 transition">Verify Ownership</Link></li>
              <li><Link to="/dashboard" className="hover:text-emerald-500 transition">User Dashboard</Link></li>
              <li><Link to="/login" className="hover:text-emerald-500 transition">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-emerald-500 transition">Create Account</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <p>© {new Date().getFullYear()} LostLink. Built for tamper-resistant item recovery.</p>
          <p>Zero personal data stored on-chain • Ethereum Sepolia Testnet</p>
        </div>
      </div>
    </footer>
  );
}
