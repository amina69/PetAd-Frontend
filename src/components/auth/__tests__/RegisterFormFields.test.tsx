import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RegisterForm } from "../RegisterForm";
import { authService } from "../../../api/authService";
import { ApiError } from "../../../lib/api-errors";

const renderForm = () =>
  render(
    <MemoryRouter>
      <RegisterForm />
    </MemoryRouter>,
  );

/** Fills every field but leaves the terms box alone. */
async function fillFields() {
  await userEvent.type(screen.getByLabelText(/email address/i), "ada@example.com");
  await userEvent.type(screen.getByLabelText(/full name/i), "Ada Lovelace");
  await userEvent.type(screen.getByLabelText(/^nin/i), "12345678901");
  await userEvent.type(screen.getByLabelText(/^password$/i), "mellow trumpet harbour");
}

const submit = () => userEvent.click(screen.getByRole("button", { name: /create an account/i }));

describe("RegisterForm", () => {
  beforeEach(() => {
    vi.spyOn(authService, "register").mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("terms acceptance", () => {
    // The first acceptance criterion for issue #797.
    it("blocks submission without it and shows a clear message", async () => {
      renderForm();
      await fillFields();
      await submit();

      expect(authService.register).not.toHaveBeenCalled();
      const error = await screen.findByTestId("terms-error");
      expect(error).toHaveTextContent(
        "Please accept the terms of service and privacy policy to continue",
      );
      // Announced, and tied to the checkbox rather than floating loose.
      expect(error).toHaveAttribute("role", "alert");
      expect(screen.getByTestId("accept-terms")).toHaveAttribute("aria-invalid", "true");
      expect(screen.getByTestId("accept-terms")).toHaveAttribute(
        "aria-describedby",
        error.getAttribute("id"),
      );
    });

    it("submits once the box is ticked", async () => {
      renderForm();
      await fillFields();
      await userEvent.click(screen.getByTestId("accept-terms"));
      await submit();

      await waitFor(() => expect(authService.register).toHaveBeenCalledTimes(1));
    });

    it("opens the terms and privacy links in a new tab, with the opener severed", () => {
      renderForm();

      for (const [name, href] of [
        [/terms of service/i, "/legal/terms"],
        [/privacy policy/i, "/legal/privacy"],
      ] as const) {
        const link = screen.getByRole("link", { name });
        expect(link).toHaveAttribute("href", href);
        // A part-filled form must survive reading the policy.
        expect(link).toHaveAttribute("target", "_blank");
        expect(link).toHaveAttribute("rel", "noopener noreferrer");
      }
    });
  });

  describe("server errors", () => {
    // The second acceptance criterion for issue #797.
    it("shows 'Email already registered' on the email field", async () => {
      vi.mocked(authService.register).mockRejectedValue(new ApiError("Conflict", { status: 409 }));

      renderForm();
      await fillFields();
      await userEvent.click(screen.getByTestId("accept-terms"));
      await submit();

      const email = screen.getByLabelText(/email address/i);
      await waitFor(() => expect(email).toHaveAttribute("aria-invalid", "true"));

      // The message is attached to the email input, not shown in a banner.
      const describedBy = email.getAttribute("aria-describedby");
      expect(describedBy).not.toBeNull();
      expect(document.getElementById(describedBy!)).toHaveTextContent("Email already registered");
    });

    it("clears the message when the email is edited", async () => {
      vi.mocked(authService.register).mockRejectedValue(new ApiError("Conflict", { status: 409 }));

      renderForm();
      await fillFields();
      await userEvent.click(screen.getByTestId("accept-terms"));
      await submit();

      const email = screen.getByLabelText(/email address/i);
      await waitFor(() => expect(email).toHaveAttribute("aria-invalid", "true"));

      await userEvent.type(email, "x");
      expect(email).toHaveAttribute("aria-invalid", "false");
    });
  });

  describe("role choice", () => {
    it("offers seeker and caretaker, defaulting to seeker", () => {
      renderForm();
      expect(screen.getByTestId("role-seeker")).toBeChecked();
      expect(screen.getByTestId("role-caretaker")).not.toBeChecked();
    });

    it("sends the chosen role", async () => {
      renderForm();
      await fillFields();
      await userEvent.click(screen.getByTestId("role-caretaker"));
      await userEvent.click(screen.getByTestId("accept-terms"));
      await submit();

      await waitFor(() => expect(authService.register).toHaveBeenCalled());
      expect(vi.mocked(authService.register).mock.calls[0]![0].role).toBe("caretaker");
    });

    it("groups the options for assistive technology", () => {
      renderForm();
      const group = screen.getByRole("radiogroup");
      expect(within(group).getAllByRole("radio")).toHaveLength(2);
    });
  });

  describe("password", () => {
    it("asks the browser not to offer a saved password", () => {
      renderForm();
      expect(screen.getByLabelText(/^password$/i)).toHaveAttribute("autocomplete", "new-password");
    });

    it("shows no meter until something is typed", () => {
      renderForm();
      expect(screen.queryByTestId("password-strength")).toBeNull();
    });

    it("rates a long passphrase as strong", async () => {
      renderForm();
      await userEvent.type(screen.getByLabelText(/^password$/i), "mellow trumpet harbour lantern");
      expect(screen.getByTestId("password-strength-label")).toHaveTextContent("Strong");
    });

    it("warns about a common password without blocking it outright", async () => {
      renderForm();
      await userEvent.type(screen.getByLabelText(/^password$/i), "password123");
      expect(screen.getByTestId("password-strength")).toHaveTextContent(/commonly used/i);
    });

    it("announces the guidance politely, not assertively", async () => {
      renderForm();
      await userEvent.type(screen.getByLabelText(/^password$/i), "mellow");
      // It updates on every keystroke; interrupting mid-password would be worse
      // than saying nothing.
      expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    });
  });
});
