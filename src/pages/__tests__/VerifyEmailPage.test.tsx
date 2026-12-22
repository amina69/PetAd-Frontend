import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authService } from "../../api/authService";
import { ApiError } from "../../lib/api-errors";
import VerifyEmailPage from "../VerifyEmailPage";

vi.mock("../../api/authService", () => ({
  authService: {
    verifyEmail: vi.fn(),
  },
}));

const mockedVerify = vi.mocked(authService.verifyEmail);

function renderPage(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
        <Route path="/home" element={<div>Home destination</div>} />
        <Route path="/login" element={<div>Login destination</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("VerifyEmailPage", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    mockedVerify.mockReset();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("shows a success state and marks the stored user verified", async () => {
    localStorage.setItem(
      "petad_user",
      JSON.stringify({ id: "user-1", email: "owner@example.com", emailVerified: false }),
    );
    mockedVerify.mockResolvedValue({ message: "Email verified successfully." });
    renderPage("/verify-email?token=valid-token");

    expect(await screen.findByText(/email verified successfully/i)).toBeInTheDocument();
    expect(mockedVerify).toHaveBeenCalledWith("valid-token");
    const stored = JSON.parse(localStorage.getItem("petad_user") ?? "{}");
    expect(stored.emailVerified).toBe(true);
  });

  it("shows an expired state for an expired token", async () => {
    mockedVerify.mockRejectedValue(
      new ApiError("Verification link expired", { status: 410 }),
    );
    renderPage("/verify-email?token=expired-token");

    expect(await screen.findByText(/verification link expired/i)).toBeInTheDocument();
    expect(screen.getByText(/expired or is invalid/i)).toBeInTheDocument();
  });

  it("shows an expired state when the token is missing", async () => {
    renderPage("/verify-email");

    await waitFor(() => {
      expect(screen.getByText(/verification link expired/i)).toBeInTheDocument();
    });
    expect(mockedVerify).not.toHaveBeenCalled();
  });

  it("supports tokens supplied as a route parameter", async () => {
    mockedVerify.mockResolvedValue({ message: "Email verified successfully." });
    renderPage("/verify-email/route-token");

    expect(await screen.findByText(/email verified successfully/i)).toBeInTheDocument();
    expect(mockedVerify).toHaveBeenCalledWith("route-token");
  });
});
