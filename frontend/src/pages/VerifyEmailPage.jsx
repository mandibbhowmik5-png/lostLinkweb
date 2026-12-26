import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, XCircle } from "lucide-react";
import { authService } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "../components/ui/UIPrimitives";

export function VerifyEmailPage() {
  const { token } = useParams();
  const { updateLocalUser } = useAuth();
  const [state, setState] = useState({ status: "loading", message: "" });

  useEffect(() => {
    authService
      .verifyEmail(token)
      .then((res) => {
        if (res.user) updateLocalUser(res.user);
        setState({ status: "success", message: res.message || "Email verified!" });
      })
      .catch((err) => {
        setState({
          status: "error",
          message: err?.response?.data?.message || "Verification link is invalid or expired.",
        });
      });
  }, [token]);

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <div className="glass-panel p-8 text-center space-y-4">
        {state.status === "loading" && (
          <>
            <Spinner size="lg" className="mx-auto" />
            <p className="text-sm text-slate-400">Verifying your email address...</p>
          </>
        )}
        {state.status === "success" && (
          <>
            <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Email Verified</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{state.message}</p>
            <Link to="/dashboard" className="btn-primary inline-flex">
              Go to Dashboard
            </Link>
          </>
        )}
        {state.status === "error" && (
          <>
            <XCircle className="h-12 w-12 text-rose-400 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Verification Failed</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{state.message}</p>
            <Link to="/login" className="btn-secondary inline-flex">
              Back to Sign In
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
