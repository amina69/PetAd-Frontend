import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock, MailWarning, XCircle } from "lucide-react";
import { authService } from "../api/authService";
import { ApiError } from "../lib/api-errors";
import { markEmailVerified } from "../lib/emailVerification";
import { useAuth } from "../hooks/useAuth";

type VerificationStatus = "loading" | "success" | "expired" | "error";

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const params = useParams<{ token?: string; verificationToken?: string }>();
  const token =
    searchParams.get("token") ??
    searchParams.get("code") ??
    params.token ??
    params.verificationToken ??
    "";
  const { isAuthenticated } = useAuth();
  const [status, setStatus] = useState<VerificationStatus>(() =>
    token ? "loading" : "expired",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const lastAttempt = useRef<string | null>(null);

  useEffect(() => {
    if (!token) {
      setStatus("expired");
      setErrorMessage(null);
      return;
    }

    const key = `${token}:${attempt}`;
    if (lastAttempt.current === key) return;
    lastAttempt.current = key;

    let active = true;
    setStatus("loading");
    setErrorMessage(null);

    authService
      .verifyEmail(token)
      .then(() => {
        if (!active) return;
        markEmailVerified();
        setStatus("success");
      })
      .catch((caught: unknown) => {
        if (!active) return;
        const message = caught instanceof Error ? caught.message : "";
        const expiredStatuses = [400, 401, 403, 404, 410, 422];
        if (
          (caught instanceof ApiError &&
            caught.status !== undefined &&
            expiredStatuses.includes(caught.status)) ||
          /expired|invalid/i.test(message)
        ) {
          setStatus("expired");
          return;
        }
        setStatus("error");
        setErrorMessage(
          message || "We could not verify your email address. Please try again.",
        );
      });

    return () => {
      active = false;
    };
  }, [attempt, token]);

  const continueTo = isAuthenticated ? "/home" : "/login";
  const continueLabel = isAuthenticated ? "Continue to home" : "Continue to sign in";

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-white px-4 py-12">
      <section
        className="w-full max-w-[480px] rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm"
        aria-live="polite"
      >
        {status === "loading" ? (
          <div role="status" data-testid="verify-email-loading">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-500">
              <Clock size={26} aria-hidden="true" className="animate-pulse" />
            </div>
            <h1 className="text-[22px] font-bold text-[#0D162B]">
              Verifying your email address…
            </h1>
            <p className="mt-2 text-[14px] text-gray-500">
              Please wait while we confirm your verification link.
            </p>
          </div>
        ) : null}

        {status === "success" ? (
          <div data-testid="verify-email-success">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={28} aria-hidden="true" />
            </div>
            <h1 className="text-[22px] font-bold text-[#0D162B]">
              Email verified successfully!
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-gray-500">
              Your email address is confirmed. You can now adopt pets, request
              custody, and send messages.
            </p>
            <Link
              to={continueTo}
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#E84D2A] px-5 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#d4431f]"
            >
              {continueLabel}
            </Link>
          </div>
        ) : null}

        {status === "expired" ? (
          <div data-testid="verify-email-expired">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <XCircle size={28} aria-hidden="true" />
            </div>
            <h1 className="text-[22px] font-bold text-[#0D162B]">
              Verification link expired
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-gray-500">
              This verification link has expired or is invalid. Please request
              a new verification email from the banner on your account.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link
                to="/home"
                className="inline-flex w-full items-center justify-center rounded-xl bg-[#E84D2A] px-5 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#d4431f]"
              >
                Back to home
              </Link>
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-5 py-3 text-[14px] font-semibold text-[#0D162B] transition-colors hover:bg-gray-100"
              >
                Back to sign in
              </Link>
            </div>
          </div>
        ) : null}

        {status === "error" ? (
          <div role="alert" data-testid="verify-email-error">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <MailWarning size={28} aria-hidden="true" />
            </div>
            <h1 className="text-[22px] font-bold text-[#0D162B]">
              Unable to verify email
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-gray-500">
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={() => setAttempt((current) => current + 1)}
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#E84D2A] px-5 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#d4431f]"
            >
              Try again
            </button>
          </div>
        ) : null}
      </section>
    </main>
  );
}

export default VerifyEmailPage;
