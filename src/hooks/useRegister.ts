import { useCallback, useMemo, useState } from "react";
import { authService } from "../api/authService";
import { ApiError, ValidationApiError } from "../lib/api-errors";
import { MIN_PASSWORD_LENGTH, estimateStrength } from "../lib/password-strength";
import type { PasswordStrength } from "../lib/password-strength";

/**
 * What the visitor is signing up to do.
 *
 * Distinct from `UserRole` in `types/auth`, which is an authorisation role the
 * server assigns. This is the choice made at registration.
 */
export type RegistrationRole = "seeker" | "caretaker";

export interface RegisterFormValues {
  fullName: string;
  email: string;
  nin: string;
  password: string;
  role: RegistrationRole;
  /** Terms and privacy acceptance. Submission is blocked until this is true. */
  acceptedTerms: boolean;
}

export type RegisterFieldErrors = Partial<Record<keyof RegisterFormValues, string>>;

export function emptyRegisterValues(): RegisterFormValues {
  return {
    fullName: "",
    email: "",
    nin: "",
    password: "",
    role: "seeker",
    acceptedTerms: false,
  };
}

/**
 * Maps a server field name onto a form field.
 *
 * The API may use its own casing or wording, so a response that names a field
 * we do not know about is surfaced as a form-level error rather than silently
 * dropped — an error the visitor cannot see is worse than an untidy one.
 */
const SERVER_FIELD_ALIASES: Record<string, keyof RegisterFormValues> = {
  email: "email",
  emailAddress: "email",
  email_address: "email",
  fullName: "fullName",
  full_name: "fullName",
  name: "fullName",
  nin: "nin",
  password: "password",
  role: "role",
};

export function mapServerFields(fields: Record<string, string[]>): {
  fieldErrors: RegisterFieldErrors;
  unmapped: string[];
} {
  const fieldErrors: RegisterFieldErrors = {};
  const unmapped: string[] = [];

  for (const [key, messages] of Object.entries(fields)) {
    const message = messages[0];
    if (!message) continue;

    const field = SERVER_FIELD_ALIASES[key];
    if (field) fieldErrors[field] = message;
    else unmapped.push(message);
  }

  return { fieldErrors, unmapped };
}

export interface UseRegisterResult {
  values: RegisterFormValues;
  errors: RegisterFieldErrors;
  /** An error that belongs to no single field. */
  formError: string | null;
  isSubmitting: boolean;
  succeeded: boolean;
  strength: PasswordStrength;
  setValue: <K extends keyof RegisterFormValues>(field: K, value: RegisterFormValues[K]) => void;
  submit: () => Promise<boolean>;
  reset: () => void;
}

/**
 * Registration form state, validation and submission.
 *
 * Kept apart from the markup so the rules can be tested directly — the two
 * acceptance criteria of issue #797 are both rules, not rendering: submission
 * is blocked without terms acceptance, and a taken email lands on the email
 * field rather than in a banner.
 */
export function useRegister(): UseRegisterResult {
  const [values, setValues] = useState<RegisterFormValues>(emptyRegisterValues);
  const [errors, setErrors] = useState<RegisterFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  const strength = useMemo(() => estimateStrength(values.password), [values.password]);

  const setValue = useCallback(
    <K extends keyof RegisterFormValues>(field: K, value: RegisterFormValues[K]) => {
      setValues((current) => ({ ...current, [field]: value }));
      // Clear the field's error as soon as it is touched: holding on to a
      // stale complaint while someone is fixing it is just noise.
      setErrors((current) => (current[field] === undefined ? current : { ...current, [field]: undefined }));
      setFormError(null);
    },
    [],
  );

  const validate = useCallback((candidate: RegisterFormValues): RegisterFieldErrors => {
    const next: RegisterFieldErrors = {};

    if (!candidate.fullName.trim()) next.fullName = "Full name is required";
    else if (candidate.fullName.trim().length < 2) next.fullName = "Please enter your full name";

    if (!candidate.email.trim()) next.email = "Email address is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate.email.trim())) {
      next.email = "Please enter a valid email address";
    }

    if (!candidate.nin.trim()) next.nin = "NIN is required";
    else if (candidate.nin.trim().length < 11) next.nin = "NIN must be at least 11 characters";

    if (!candidate.password) next.password = "Password is required";
    else if (candidate.password.length < MIN_PASSWORD_LENGTH) {
      // Length is the only hard rule: no composition requirements.
      next.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
    }

    if (!candidate.acceptedTerms) {
      next.acceptedTerms = "Please accept the terms of service and privacy policy to continue";
    }

    return next;
  }, []);

  const submit = useCallback(async (): Promise<boolean> => {
    const found = validate(values);
    setErrors(found);
    setFormError(null);

    if (Object.keys(found).length > 0) return false;

    setIsSubmitting(true);
    try {
      await authService.register({
        email: values.email.trim(),
        fullName: values.fullName.trim(),
        nin: values.nin.trim(),
        password: values.password,
        role: values.role,
        acceptedTermsAt: new Date().toISOString(),
      });
      setSucceeded(true);
      return true;
    } catch (error) {
      // A conflict is about one field, so it belongs on that field.
      if (error instanceof ApiError && error.status === 409) {
        setErrors((current) => ({ ...current, email: "Email already registered" }));
        return false;
      }

      if (error instanceof ValidationApiError) {
        const { fieldErrors, unmapped } = mapServerFields(error.fields);
        setErrors((current) => ({ ...current, ...fieldErrors }));
        if (Object.keys(fieldErrors).length === 0 || unmapped.length > 0) {
          setFormError(unmapped[0] ?? error.message);
        }
        return false;
      }

      setFormError(
        error instanceof Error ? error.message : "Registration failed. Please try again.",
      );
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, [validate, values]);

  const reset = useCallback(() => {
    setValues(emptyRegisterValues());
    setErrors({});
    setFormError(null);
    setSucceeded(false);
  }, []);

  return { values, errors, formError, isSubmitting, succeeded, strength, setValue, submit, reset };
}
