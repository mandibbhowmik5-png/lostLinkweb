import React from "react";
import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center space-y-4">
      <div className="glass-card p-10 space-y-4">
        <Compass className="h-12 w-12 text-emerald-500 mx-auto" />
        <h1 className="text-5xl font-black gradient-text">404</h1>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Page Not Found</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          This link seems to be lost — let's get you back to LostLink.
        </p>
        <Link to="/" className="btn-primary inline-flex mt-2">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
