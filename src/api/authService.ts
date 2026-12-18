import { apiClient } from "../lib/api-client";
import { ApiError } from "../lib/api-errors";
import type {
  PasswordResetRequestPayload,
  PasswordResetPayload,
  PasswordResetRequestResponse,
  PasswordResetResponse,
  ResendVerificationResponse,
  VerifyEmailResponse,
} from "../types/auth";

export interface RegisterPayload {
  email: string;
  fullName: string;
  nin: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    emailVerified?: boolean;
  };
}

export const authService = {
  async register(payload: RegisterPayload): Promise<void> {
    await apiClient.post("/auth/register", payload);
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>("/auth/login", payload);
  },

  async requestPasswordReset(
    payload: PasswordResetRequestPayload,
  ): Promise<PasswordResetRequestResponse> {
    return apiClient.post<PasswordResetRequestResponse>(
      "/auth/request-password-reset",
      payload,
    );
  },

  async resetPassword(
    payload: PasswordResetPayload,
  ): Promise<PasswordResetResponse> {
    return apiClient.post<PasswordResetResponse>(
      "/auth/reset-password",
      payload,
    );
  },

  async resendVerification(email?: string): Promise<ResendVerificationResponse> {
    return apiClient.post<ResendVerificationResponse>(
      "/auth/resend-verification",
      email ? { email } : {},
    );
  },

  async verifyEmail(token: string): Promise<VerifyEmailResponse> {
    try {
      return await apiClient.post<VerifyEmailResponse>("/auth/verify-email", {
        token,
      });
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 400 ||
          error.status === 404 ||
          error.status === 405)
      ) {
        return apiClient.get<VerifyEmailResponse>(
          `/auth/verify-email?token=${encodeURIComponent(token)}`,
        );
      }
      throw error;
    }
  },
};
