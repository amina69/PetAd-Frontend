import type { PasswordStrength } from "../../lib/password-strength";

export interface PasswordStrengthMeterProps {
  strength: PasswordStrength;
  /** Used only to decide whether to show anything at all. */
  password: string;
}

const BAR_COLOURS = [
  "bg-red-500",
  "bg-red-400",
  "bg-amber-400",
  "bg-lime-500",
  "bg-green-600",
] as const;

/**
 * Shows how strong a password is, and what would most improve it.
 *
 * Guidance rather than a gate: a weak score never blocks submission, so the
 * meter is advisory and announced politely. Only the length rule is enforced,
 * and that surfaces as a normal field error.
 */
export function PasswordStrengthMeter({ strength, password }: PasswordStrengthMeterProps) {
  if (password === "") return null;

  return (
    <div className="flex flex-col gap-1" data-testid="password-strength">
      <div className="flex items-center gap-2">
        <div className="flex h-1 flex-1 gap-1" aria-hidden="true">
          {[0, 1, 2, 3].map((segment) => (
            <div
              key={segment}
              className={`h-full flex-1 rounded-full transition-colors ${
                segment < strength.score ? BAR_COLOURS[strength.score] : "bg-gray-200"
              }`}
            />
          ))}
        </div>
        <span className="text-xs font-medium text-gray-600" data-testid="password-strength-label">
          {strength.label}
        </span>
      </div>

      {/* Polite, not assertive: this updates on every keystroke, and
          interrupting someone mid-password is worse than saying nothing. */}
      <p className="text-xs text-gray-500" role="status" aria-live="polite">
        {strength.hint ?? "That is a strong password."}
      </p>
    </div>
  );
}
