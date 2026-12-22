import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authService } from "../../api/authService";
import { ApiError } from "../../lib/api-errors";
import {
  resetResendVerificationCooldown,
  useResendVerification,
} from "../useResendVerification";

vi.mock("../../api/authService", () => ({
  authService: {
    resendVerification: vi.fn(),
  },
}));

const mockedResend = vi.mocked(authService.resendVerification);

describe("useResendVerification", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    localStorage.clear();
    sessionStorage.clear();
    resetResendVerificationCooldown();
    mockedResend.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("enforces a 60 second cooldown with a visible countdown", async () => {
    mockedResend.mockResolvedValue({ message: "Verification email sent." });
    const { result } = renderHook(() => useResendVerification("owner@example.com"));

    expect(result.current.isDisabled).toBe(false);
    expect(result.current.remainingSeconds).toBe(0);

    await act(async () => {
      await result.current.resend();
    });

    expect(mockedResend).toHaveBeenCalledWith("owner@example.com");
    expect(result.current.isDisabled).toBe(true);
    expect(result.current.remainingSeconds).toBe(60);
    expect(result.current.successMessage).toBe("Verification email sent.");

    await act(async () => {
      await result.current.resendVerification();
    });
    expect(mockedResend).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.remainingSeconds).toBe(59);

    act(() => {
      vi.advanceTimersByTime(59000);
    });
    expect(result.current.remainingSeconds).toBe(0);
    expect(result.current.isDisabled).toBe(false);
  });

  it("keeps the cooldown after remounting", async () => {
    mockedResend.mockResolvedValue({ message: "Sent." });
    const first = renderHook(() => useResendVerification("owner@example.com"));

    await act(async () => {
      await first.result.current.resend();
    });
    first.unmount();

    act(() => {
      vi.advanceTimersByTime(10000);
    });

    const second = renderHook(() => useResendVerification("owner@example.com"));
    expect(second.result.current.remainingSeconds).toBe(50);
    expect(second.result.current.isDisabled).toBe(true);
  });

  it("blocks duplicate requests while one is in flight", async () => {
    let resolveRequest: (value: { message: string }) => void = () => {};
    mockedResend.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );
    const { result } = renderHook(() => useResendVerification("owner@example.com"));

    let firstPromise: Promise<void> | undefined;
    act(() => {
      firstPromise = result.current.resend();
      void result.current.resend();
    });
    expect(mockedResend).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveRequest({ message: "Sent." });
      await firstPromise;
    });
    expect(result.current.successMessage).toBe("Sent.");
  });

  it("starts the cooldown when the server rate limits a request", async () => {
    mockedResend.mockRejectedValue(
      new ApiError("Too many requests", { status: 429, code: "RATE_LIMITED" }),
    );
    const { result } = renderHook(() => useResendVerification("owner@example.com"));

    await act(async () => {
      await result.current.resend();
    });

    expect(result.current.error).toBe("Too many requests");
    expect(result.current.remainingSeconds).toBe(60);
    expect(result.current.isDisabled).toBe(true);
  });
});
