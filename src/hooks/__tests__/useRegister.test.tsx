import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useRegister } from "../useRegister";

describe("useRegister", () => {
  it("validates and stores terms acceptance with the rest of the form", () => {
    const { result } = renderHook(() => useRegister());

    act(() => {
      result.current.handleChange("fullName", "Pet Owner");
      result.current.handleChange("email", "owner@example.com");
      result.current.handleChange("nin", "12345678901");
      result.current.handleChange("password", "password123");
    });

    let isValid = true;
    act(() => {
      isValid = result.current.validate();
    });
    expect(isValid).toBe(false);
    expect(result.current.errors.terms).toBe(
      "You must accept the terms and privacy policy",
    );

    act(() => {
      result.current.handleChange("termsAccepted", true);
    });
    expect(result.current.form.termsAccepted).toBe(true);
    expect(result.current.errors.terms).toBeUndefined();

    act(() => {
      isValid = result.current.validate();
    });
    expect(isValid).toBe(true);
  });
});
