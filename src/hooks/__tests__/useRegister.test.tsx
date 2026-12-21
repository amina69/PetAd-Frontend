import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRegister, mapServerFields } from "../useRegister";
import { authService } from "../../api/authService";
import { ApiError, ValidationApiError } from "../../lib/api-errors";

const VALID = {
  fullName: "Ada Lovelace",
  email: "ada@example.com",
  nin: "12345678901",
  password: "mellow trumpet harbour",
} as const;

/** Fills every field and accepts the terms. */
async function fillValid(result: { current: ReturnType<typeof useRegister> }) {
  await act(async () => {
    result.current.setValue("fullName", VALID.fullName);
    result.current.setValue("email", VALID.email);
    result.current.setValue("nin", VALID.nin);
    result.current.setValue("password", VALID.password);
    result.current.setValue("acceptedTerms", true);
  });
}

describe("mapServerFields", () => {
  it("maps the server's field names onto form fields", () => {
    expect(
      mapServerFields({ email_address: ["Taken"], full_name: ["Too short"] }).fieldErrors,
    ).toEqual({ email: "Taken", fullName: "Too short" });
  });

  it("surfaces an unknown field rather than dropping it", () => {
    const { fieldErrors, unmapped } = mapServerFields({ captcha: ["Please try again"] });
    expect(fieldErrors).toEqual({});
    expect(unmapped).toEqual(["Please try again"]);
  });

  it("uses the first message when a field has several", () => {
    expect(mapServerFields({ email: ["First", "Second"] }).fieldErrors.email).toBe("First");
  });

  it("ignores a field with no messages", () => {
    expect(mapServerFields({ email: [] }).fieldErrors).toEqual({});
  });
});

describe("useRegister", () => {
  beforeEach(() => {
    vi.spyOn(authService, "register").mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts empty, as a seeker, with the terms unaccepted", () => {
    const { result } = renderHook(() => useRegister());
    expect(result.current.values.role).toBe("seeker");
    expect(result.current.values.acceptedTerms).toBe(false);
    expect(result.current.errors).toEqual({});
  });

  describe("terms acceptance", () => {
    // The first acceptance criterion for issue #797.
    it("blocks submission without it, and says why", async () => {
      const { result } = renderHook(() => useRegister());
      await fillValid(result);

      await act(async () => {
        result.current.setValue("acceptedTerms", false);
      });

      let submitted: boolean | undefined;
      await act(async () => {
        submitted = await result.current.submit();
      });

      expect(submitted).toBe(false);
      expect(authService.register).not.toHaveBeenCalled();
      expect(result.current.errors.acceptedTerms).toBe(
        "Please accept the terms of service and privacy policy to continue",
      );
    });

    it("allows submission once accepted", async () => {
      const { result } = renderHook(() => useRegister());
      await fillValid(result);

      let submitted: boolean | undefined;
      await act(async () => {
        submitted = await result.current.submit();
      });

      expect(submitted).toBe(true);
      expect(authService.register).toHaveBeenCalledTimes(1);
      expect(result.current.errors.acceptedTerms).toBeUndefined();
    });

    it("clears the complaint as soon as the box is ticked", async () => {
      const { result } = renderHook(() => useRegister());
      await act(async () => {
        await result.current.submit();
      });
      expect(result.current.errors.acceptedTerms).toBeDefined();

      await act(async () => {
        result.current.setValue("acceptedTerms", true);
      });
      expect(result.current.errors.acceptedTerms).toBeUndefined();
    });

    it("records when the terms were accepted", async () => {
      const { result } = renderHook(() => useRegister());
      await fillValid(result);
      await act(async () => {
        await result.current.submit();
      });

      const payload = vi.mocked(authService.register).mock.calls[0]![0];
      expect(Number.isNaN(Date.parse(payload.acceptedTermsAt!))).toBe(false);
    });
  });

  describe("server errors", () => {
    // The second acceptance criterion for issue #797.
    it("puts a 409 on the email field, not in a banner", async () => {
      vi.mocked(authService.register).mockRejectedValue(
        new ApiError("Conflict", { status: 409 }),
      );

      const { result } = renderHook(() => useRegister());
      await fillValid(result);
      await act(async () => {
        await result.current.submit();
      });

      await waitFor(() => {
        expect(result.current.errors.email).toBe("Email already registered");
      });
      expect(result.current.formError).toBeNull();
    });

    it("maps a validation response onto the fields it names", async () => {
      vi.mocked(authService.register).mockRejectedValue(
        new ValidationApiError("Invalid", {
          email: ["Email already registered"],
          nin: ["That NIN is not recognised"],
        }),
      );

      const { result } = renderHook(() => useRegister());
      await fillValid(result);
      await act(async () => {
        await result.current.submit();
      });

      await waitFor(() => {
        expect(result.current.errors.email).toBe("Email already registered");
      });
      expect(result.current.errors.nin).toBe("That NIN is not recognised");
    });

    it("falls back to a form-level error for a field it cannot place", async () => {
      vi.mocked(authService.register).mockRejectedValue(
        new ValidationApiError("Invalid", { captcha: ["Please try again"] }),
      );

      const { result } = renderHook(() => useRegister());
      await fillValid(result);
      await act(async () => {
        await result.current.submit();
      });

      await waitFor(() => {
        expect(result.current.formError).toBe("Please try again");
      });
    });

    it("reports an unexpected failure at form level", async () => {
      vi.mocked(authService.register).mockRejectedValue(new Error("Gateway timeout"));

      const { result } = renderHook(() => useRegister());
      await fillValid(result);
      await act(async () => {
        await result.current.submit();
      });

      await waitFor(() => {
        expect(result.current.formError).toBe("Gateway timeout");
      });
    });

    it("stops submitting whether it succeeded or failed", async () => {
      vi.mocked(authService.register).mockRejectedValue(new Error("nope"));

      const { result } = renderHook(() => useRegister());
      await fillValid(result);
      await act(async () => {
        await result.current.submit();
      });

      expect(result.current.isSubmitting).toBe(false);
    });
  });

  describe("validation", () => {
    it.each([
      ["fullName", "", "Full name is required"],
      ["email", "", "Email address is required"],
      ["email", "not-an-email", "Please enter a valid email address"],
      ["nin", "", "NIN is required"],
      ["nin", "123", "NIN must be at least 11 characters"],
      ["password", "", "Password is required"],
    ] as const)("rejects %s = %j", async (field, value, message) => {
      const { result } = renderHook(() => useRegister());
      await fillValid(result);
      await act(async () => {
        result.current.setValue(field, value);
      });
      await act(async () => {
        await result.current.submit();
      });

      expect(result.current.errors[field]).toBe(message);
      expect(authService.register).not.toHaveBeenCalled();
    });

    it("enforces length on the password and nothing else", async () => {
      const { result } = renderHook(() => useRegister());
      await fillValid(result);
      await act(async () => {
        result.current.setValue("password", "short");
      });
      await act(async () => {
        await result.current.submit();
      });

      expect(result.current.errors.password).toMatch(/at least 12 characters/);
    });

    it("accepts a password with no digits, symbols or capitals", async () => {
      const { result } = renderHook(() => useRegister());
      await fillValid(result);
      await act(async () => {
        result.current.setValue("password", "mellow trumpet harbour lantern");
      });
      await act(async () => {
        await result.current.submit();
      });

      expect(result.current.errors.password).toBeUndefined();
      expect(authService.register).toHaveBeenCalled();
    });

    it("trims whitespace before sending", async () => {
      const { result } = renderHook(() => useRegister());
      await fillValid(result);
      await act(async () => {
        result.current.setValue("email", "  ada@example.com  ");
      });
      await act(async () => {
        await result.current.submit();
      });

      expect(vi.mocked(authService.register).mock.calls[0]![0].email).toBe("ada@example.com");
    });
  });

  describe("role", () => {
    it("sends the chosen role", async () => {
      const { result } = renderHook(() => useRegister());
      await fillValid(result);
      await act(async () => {
        result.current.setValue("role", "caretaker");
      });
      await act(async () => {
        await result.current.submit();
      });

      expect(vi.mocked(authService.register).mock.calls[0]![0].role).toBe("caretaker");
    });
  });

  it("exposes live password strength", async () => {
    const { result } = renderHook(() => useRegister());
    await act(async () => {
      result.current.setValue("password", "mellow trumpet harbour lantern");
    });

    expect(result.current.strength.score).toBe(4);
    expect(result.current.strength.meetsMinimum).toBe(true);
  });

  it("resets back to empty", async () => {
    const { result } = renderHook(() => useRegister());
    await fillValid(result);
    await act(async () => {
      result.current.reset();
    });

    expect(result.current.values).toEqual({
      fullName: "",
      email: "",
      nin: "",
      password: "",
      role: "seeker",
      acceptedTerms: false,
    });
  });
});
