import { Link } from "react-router-dom";
import { CheckCircle2, MailWarning, RotateCw } from "lucide-react";
import { useEmailVerification } from "../../hooks/useEmailVerification";
import { useResendVerification } from "../../hooks/useResendVerification";

export function VerifyEmailBanner() {
  const { isEmailVerified, email } = useEmailVerification();
  const {
    resend,
    remainingSeconds,
    isDisabled,
    isSending,
    error,
    successMessage,
  } = useResendVerification(email);

  if (isEmailVerified) return null;

  const buttonLabel = isSending
    ? "Sending…"
    : remainingSeconds > 0
      ? `Resend in ${remainingSeconds}s`
      : "Resend verification email";

  return (
    <div
      role="region"
      aria-label="Email verification notice"
      data-testid="verify-email-banner"
      className="w-full border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-[13px] text-amber-900"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 sm:items-center">
          <MailWarning
            size={16}
            className="mt-0.5 shrink-0 text-amber-600 sm:mt-0"
            aria-hidden="true"
          />
          <p>
            Please verify your email address to adopt pets, request custody,
            or send messages.{" "}
            <Link
              to="/verify-email"
              className="font-semibold underline underline-offset-2 hover:text-amber-700"
            >
              Verify email
            </Link>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <button
            type="button"
            onClick={() => void resend()}
            disabled={isDisabled}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RotateCw
              size={13}
              aria-hidden="true"
              className={isSending ? "animate-spin" : undefined}
            />
            {buttonLabel}
          </button>
        </div>
      </div>

      {successMessage ? (
        <p
          role="status"
          className="mx-auto mt-2 flex max-w-6xl items-center gap-1.5 text-[12px] font-medium text-emerald-700"
        >
          <CheckCircle2 size={14} aria-hidden="true" />
          {successMessage}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="mx-auto mt-2 max-w-6xl text-[12px] font-medium text-red-600"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default VerifyEmailBanner;
