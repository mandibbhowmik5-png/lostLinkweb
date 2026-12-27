import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, XCircle, Mail } from "lucide-react";
import { authService } from "../services/authService";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Spinner } from "../components/ui/UIPrimitives";
import { getErrorMessage } from "../utils/format";

export function VerifyEmailPage() {
  const { token } = useParams();
  const { user, isAuthenticated, updateLocalUser } = useAuth();
  const toast = useToast();
  const calledRef = useRef(false);
  const [state, setState] = useState({ status: "loading", message: "" });
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (calledRef.current) return;
    calledRef.current = true;

    authService
      .verifyEmail(token)
      .then((res) => {
        if (res.user) updateLocalUser(res.user);
        setState({ status: "success", message: res.message || "Email verified!" });
      })
      .catch((err) => {
        if (user?.isEmailVerified) {
          setState({
            status: "success",
            message: "Your email address is already verified!",
          });
          return;
        }
        setState({
          status: "error",
          message: err?.response?.data?.message || "Verification link is invalid or expired.",
        });
      });
  }, [token]);

  const handleResend = async () => {
    setResending(true);
    try {
      const res = await authService.resendVerification();
      toast.success(res.message || "New verification email sent!");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <div className="glass-panel p-8 text-center space-y-4">
        {state.status === "loading" && (
          <>
            <Spinner size="lg" className="mx-auto" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Verifying your email address...
            </p>
          </>
        )}
        {state.status === "success" && (
          <>
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Email Verified</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{state.message}</p>
            <Link to="/dashboard" className="btn-primary inline-flex">
              Go to Dashboard
            </Link>
          </>
        )}
        {state.status === "error" && (
          <>
            <XCircle className="h-12 w-12 text-rose-500 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Verification Failed</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{state.message}</p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {isAuthenticated && !user?.isEmailVerified && (
                <button
                  onClick={handleResend}
                  disabled={resending}
                  className="btn-primary inline-flex text-xs"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {resending ? "Sending..." : "Resend Verification Email"}
                </button>
              )}
              <Link to={isAuthenticated ? "/dashboard" : "/login"} className="btn-secondary inline-flex text-xs">
                {isAuthenticated ? "Go to Dashboard" : "Back to Sign In"}
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
