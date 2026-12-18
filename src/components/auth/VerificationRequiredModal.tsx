import { useEffect } from "react";
import { Link } from "react-router-dom";
import { MailWarning, X } from "lucide-react";

interface VerificationRequiredModalProps {
  open: boolean;
  onClose: () => void;
  action?: string;
}

export function VerificationRequiredModal({
  open,
  onClose,
  action = "continue",
}: VerificationRequiredModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verification-required-title"
      aria-describedby="verification-required-description"
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-[420px] overflow-hidden rounded-2xl bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute end-4 top-4 rounded-full p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
        >
          <X size={18} aria-hidden="true" />
        </button>
        <div className="bg-gradient-to-br from-[#0D1B2A] to-[#1a2f47] px-8 pb-8 pt-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-white/10">
            <MailWarning size={26} className="text-white" aria-hidden="true" />
          </div>
          <h2
            id="verification-required-title"
            className="mb-2 text-[22px] font-bold text-white"
          >
            Verify Your Email
          </h2>
          <p
            id="verification-required-description"
            className="mx-auto max-w-[300px] text-[14px] leading-relaxed text-blue-100/80"
          >
            Please verify your email address to {action}. Email verification
            keeps adoptions, custody requests, and messaging safe.
          </p>
        </div>
        <div className="flex flex-col gap-3 px-8 py-7">
          <Link
            to="/verify-email"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#E84D2A] py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#d4431f] focus:ring-4 focus:ring-[#E84D2A]/25"
          >
            Verify email
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="text-center text-[13px] text-gray-400 transition-colors hover:text-gray-600"
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
