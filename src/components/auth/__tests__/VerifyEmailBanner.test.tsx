import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authService } from "../../../api/authService";
import { VerifyEmailBanner } from "../VerifyEmailBanner";
import { resetResendVerificationCooldown } from "../../../hooks/useResendVerification";

vi.mock("../../../api/authService", () => ({
  authService: {
    resendVerification: vi.fn(),
  },
}));

const mockedResend = vi.mocked(authService.resendVerification);

function setUser(emailVerified: boolean) {
  localStorage.setItem("auth_token", "token");
  localStorage.setItem(
    "petad_user",
    JSON.stringify({
      id: "user-1",
      email: "owner@example.com",
      fullName: "Owner",
      role: "USER",
      emailVerified,
    }),
  );
}

describe("VerifyEmailBanner", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    resetResendVerificationCooldown();
    mockedResend.mockReset();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    resetResendVerificationCooldown();
  });

  it("renders for unverified users with a link to verification", () => {
    setUser(false);
    render(
      <MemoryRouter>
        <VerifyEmailBanner />
      </MemoryRouter>,
    );

    expect(screen.getByTestId("verify-email-banner")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /verify email/i })).toHaveAttribute(
      "href",
      "/verify-email",
    );
  });

  it("hides for verified users", () => {
    setUser(true);
    render(
      <MemoryRouter>
        <VerifyEmailBanner />
      </MemoryRouter>,
    );

    expect(screen.queryByTestId("verify-email-banner")).not.toBeInTheDocument();
  });

  it("disables resend with a countdown after clicking", async () => {
    setUser(false);
    mockedResend.mockResolvedValue({ message: "Verification email sent." });
    render(
      <MemoryRouter>
        <VerifyEmailBanner />
      </MemoryRouter>,
    );

    const button = screen.getByRole("button", {
      name: /resend verification email/i,
    });
    expect(button).toBeEnabled();
    fireEvent.click(button);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /resend in \d+s/i }),
      ).toBeDisabled();
    });
    expect(
      await screen.findByText("Verification email sent."),
    ).toBeInTheDocument();
    expect(mockedResend).toHaveBeenCalledWith("owner@example.com");
  });

  it("shows an error when resending fails", async () => {
    setUser(false);
    mockedResend.mockRejectedValue(new Error("Network unavailable"));
    render(
      <MemoryRouter>
        <VerifyEmailBanner />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /resend verification email/i }),
    );
    expect(await screen.findByText("Network unavailable")).toBeInTheDocument();
  });
});
