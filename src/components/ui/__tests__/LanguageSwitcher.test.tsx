import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../../i18n";
import { LANGUAGE_STORAGE_KEY } from "../../../i18n/languages";
import { LanguageSwitcher } from "../LanguageSwitcher";

const mocks = vi.hoisted(() => ({
  isAuthenticated: false,
  fetchProfile: vi.fn(),
  updateProfileLanguage: vi.fn(),
}));

vi.mock("../../../hooks/useAuth", () => ({
  useAuth: () => ({ isAuthenticated: mocks.isAuthenticated }),
}));

vi.mock("../../../api/profileService", () => ({
  fetchProfile: mocks.fetchProfile,
  updateProfileLanguage: mocks.updateProfileLanguage,
}));

describe("LanguageSwitcher", () => {
  beforeEach(() => {
    mocks.isAuthenticated = false;
    mocks.fetchProfile.mockReset();
    mocks.updateProfileLanguage.mockReset();
    mocks.fetchProfile.mockResolvedValue({});
    mocks.updateProfileLanguage.mockResolvedValue({});
    localStorage.clear();
    void i18n.changeLanguage("en");
  });

  afterEach(async () => {
    await i18n.changeLanguage("en");
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("lists each language by its own name", async () => {
    render(<LanguageSwitcher />);

    const select = await screen.findByRole("combobox");
    const options = Array.from(select.querySelectorAll("option")).map(
      (option) => option.textContent,
    );

    expect(options).toEqual(["English", "Español"]);
  });

  it("stores the choice and changes the active language", async () => {
    render(<LanguageSwitcher />);
    const select = await screen.findByRole("combobox");

    fireEvent.change(select, { target: { value: "es" } });

    await waitFor(() => expect(i18n.language).toBe("es"));
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("es");
    expect(mocks.updateProfileLanguage).not.toHaveBeenCalled();
  });

  it("saves the choice to the profile when signed in", async () => {
    mocks.isAuthenticated = true;
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");

    render(<LanguageSwitcher />);
    const select = await screen.findByRole("combobox");

    fireEvent.change(select, { target: { value: "es" } });

    await waitFor(() =>
      expect(mocks.updateProfileLanguage).toHaveBeenCalledWith("es"),
    );
  });

  it("restores the profile language on a new device", async () => {
    mocks.isAuthenticated = true;
    mocks.fetchProfile.mockResolvedValue({ language: "es" });

    render(<LanguageSwitcher />);

    await waitFor(() => expect(i18n.language).toBe("es"));
    expect(mocks.fetchProfile).toHaveBeenCalled();
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("es");
  });

  it("keeps the local choice instead of overriding it from the profile", async () => {
    mocks.isAuthenticated = true;
    mocks.fetchProfile.mockResolvedValue({ language: "es" });
    localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");

    render(<LanguageSwitcher />);

    await waitFor(() => expect(screen.getByRole("combobox")).toBeInTheDocument());
    expect(mocks.fetchProfile).not.toHaveBeenCalled();
    expect(i18n.language).toBe("en");
  });
});
