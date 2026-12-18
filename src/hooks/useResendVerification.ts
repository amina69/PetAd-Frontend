import { useCallback, useEffect, useRef, useState } from "react";
import { authService } from "../api/authService";
import { ApiError } from "../lib/api-errors";
import { useEmailVerification } from "./useEmailVerification";

export const RESEND_COOLDOWN_SECONDS = 60;
export const RESEND_COOLDOWN_MS = RESEND_COOLDOWN_SECONDS * 1000;
const RESEND_STORAGE_KEY = "petad:verification-resend-at";

function readLastResendAt(): number | null {
  if (typeof window === "undefined") return null;
  const raw =
    window.localStorage.getItem(RESEND_STORAGE_KEY) ??
    window.sessionStorage.getItem(RESEND_STORAGE_KEY);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function writeLastResendAt(timestamp: number): void {
  if (typeof window === "undefined") return;
  const value = String(timestamp);
  window.localStorage.setItem(RESEND_STORAGE_KEY, value);
  window.sessionStorage.setItem(RESEND_STORAGE_KEY, value);
}

export function resetResendVerificationCooldown(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(RESEND_STORAGE_KEY);
  window.sessionStorage.removeItem(RESEND_STORAGE_KEY);
}

function getRemainingSeconds(): number {
  const lastResendAt = readLastResendAt();
  if (lastResendAt === null) return 0;
  const elapsed = Date.now() - lastResendAt;
  if (elapsed < 0 || elapsed >= RESEND_COOLDOWN_MS) return 0;
  return Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
}

export function useResendVerification(emailOverride?: string) {
  const { email: storedEmail } = useEmailVerification();
  const email = emailOverride ?? storedEmail;
  const [remainingSeconds, setRemainingSeconds] = useState(getRemainingSeconds);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const inFlight = useRef(false);

  const coolingDown = remainingSeconds > 0;

  useEffect(() => {
    if (!coolingDown) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds(getRemainingSeconds());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [coolingDown]);

  const resend = useCallback(async () => {
    if (inFlight.current || isSending) return;
    const currentRemaining = getRemainingSeconds();
    if (currentRemaining > 0) {
      setRemainingSeconds(currentRemaining);
      return;
    }

    inFlight.current = true;
    setIsSending(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const response = email
        ? await authService.resendVerification(email)
        : await authService.resendVerification();
      writeLastResendAt(Date.now());
      setRemainingSeconds(getRemainingSeconds());
      setSuccessMessage(
        response?.message ?? "Verification email sent. Please check your inbox.",
      );
    } catch (caught: unknown) {
      const isRateLimited =
        caught instanceof ApiError &&
        (caught.status === 429 || caught.code === "RATE_LIMITED");
      if (isRateLimited) {
        writeLastResendAt(Date.now());
        setRemainingSeconds(getRemainingSeconds());
        setError(
          caught instanceof ApiError && caught.message
            ? caught.message
            : "Too many requests. Please wait before trying again.",
        );
      } else {
        setError(
          caught instanceof Error && caught.message
            ? caught.message
            : "Could not resend the verification email. Please try again.",
        );
      }
    } finally {
      inFlight.current = false;
      setIsSending(false);
    }
  }, [email, isSending]);

  const isDisabled = isSending || remainingSeconds > 0;

  return {
    resend,
    resendVerification: resend,
    resendEmail: resend,
    remainingSeconds,
    secondsRemaining: remainingSeconds,
    countdown: remainingSeconds,
    cooldownSeconds: remainingSeconds,
    cooldown: remainingSeconds,
    isDisabled,
    disabled: isDisabled,
    canResend: !isDisabled,
    isSending,
    isLoading: isSending,
    isPending: isSending,
    error,
    message: successMessage,
    successMessage,
    success: successMessage !== null,
  };
}

export default useResendVerification;
