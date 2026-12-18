export interface ApiError extends Error {
  status?: number;
  data?: unknown;
  isNetworkError?: boolean;
}

export interface ApiClientConfig {
  baseURL: string;
  headers?: Record<string, string>;
  onUnauthorized?: () => void;
  /** Per-request timeout in milliseconds. Defaults to 15_000; `0` disables it. */
  timeoutMs?: number;
  /** Alias kept for callers using the earlier config name. */
  requestTimeoutMs?: number;
  /** Automatic retries for idempotent requests (GET/HEAD). Defaults to 2. */
  maxRetries?: number;
  /** Base delay for the jittered exponential retry backoff. */
  retryBaseDelayMs?: number;
}
// Define the specific roles allowed in the app
export type UserRole = 'ADMIN' | 'SHELTER' | 'USER';

// Define what a User who USES that role
export interface User {
  id: string;
  email: string;
  role: UserRole;
  emailVerified?: boolean;
}

export interface ResendVerificationResponse {
  message: string;
}

export interface VerifyEmailPayload {
  token: string;
}

export interface VerifyEmailResponse {
  message: string;
}

// ─── Password Reset ───────────────────────────────────────────────────────

export interface PasswordResetRequestPayload {
  email: string;
}

export interface PasswordResetPayload {
  token: string;
  password: string;
}

export interface PasswordResetRequestResponse {
  message: string;
}

export interface PasswordResetResponse {
  message: string;
}