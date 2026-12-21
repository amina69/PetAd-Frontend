import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ConsentBanner, ManageCookiesButton } from "../ConsentBanner";
import {
  __resetConsentForTests,
  acceptAll,
  currentChoices,
  hasDecided,
  isGranted,
  rejectAll,
} from "../../../lib/consent";

const renderBanner = (props = {}) =>
  render(
    <MemoryRouter>
      <ConsentBanner {...props} />
    </MemoryRouter>,
  );

describe("ConsentBanner", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetConsentForTests();
  });

  afterEach(() => {
    __resetConsentForTests();
    window.localStorage.clear();
  });

  it("asks while no decision has been made", () => {
    renderBanner();
    expect(screen.getByTestId("consent-banner")).toBeInTheDocument();
  });

  it("stays out of the way once a decision exists", () => {
    acceptAll();
    renderBanner();
    expect(screen.queryByTestId("consent-banner")).toBeNull();
  });

  it("does not come back after a rejection", () => {
    rejectAll();
    renderBanner();
    expect(screen.queryByTestId("consent-banner")).toBeNull();
  });

  it("accepts everything from the banner", async () => {
    renderBanner();
    await userEvent.click(screen.getByTestId("consent-banner-accept"));

    expect(isGranted("analytics")).toBe(true);
    expect(isGranted("errorTracking")).toBe(true);
    expect(isGranted("performance")).toBe(true);
  });

  it("rejects everything optional from the banner", async () => {
    renderBanner();
    await userEvent.click(screen.getByTestId("consent-banner-reject"));

    expect(hasDecided()).toBe(true);
    expect(isGranted("analytics")).toBe(false);
    expect(currentChoices().necessary).toBe(true);
  });

  it("dismisses itself as soon as a choice is made", async () => {
    renderBanner();
    await userEvent.click(screen.getByTestId("consent-banner-accept"));
    expect(screen.queryByTestId("consent-banner")).toBeNull();
  });

  describe("choosing per category", () => {
    it("opens the category controls", async () => {
      renderBanner();
      await userEvent.click(screen.getByTestId("consent-banner-customise"));
      expect(screen.getByTestId("consent-preferences")).toBeInTheDocument();
    });

    it("saves exactly the categories that were ticked", async () => {
      renderBanner({ defaultExpanded: true });

      await userEvent.click(screen.getByTestId("consent-toggle-analytics"));
      await userEvent.click(screen.getByTestId("consent-save"));

      expect(isGranted("analytics")).toBe(true);
      expect(isGranted("errorTracking")).toBe(false);
      expect(isGranted("performance")).toBe(false);
    });

    it("will not let necessary be switched off", () => {
      renderBanner({ defaultExpanded: true });
      const necessary = screen.getByTestId("consent-toggle-necessary");

      expect(necessary).toBeChecked();
      expect(necessary).toBeDisabled();
    });

    it("goes back to the summary", async () => {
      renderBanner({ defaultExpanded: true });
      await userEvent.click(screen.getByTestId("consent-collapse"));
      expect(screen.getByTestId("consent-banner-accept")).toBeInTheDocument();
    });

    it("links to the cookie and privacy policies", () => {
      renderBanner({ defaultExpanded: true });
      expect(screen.getByRole("link", { name: "Cookie policy" })).toHaveAttribute(
        "href",
        "/legal/cookies",
      );
      expect(screen.getByRole("link", { name: "Privacy policy" })).toHaveAttribute(
        "href",
        "/legal/privacy",
      );
    });
  });

  describe("accessibility", () => {
    it("is a labelled region, not a modal dialog", () => {
      renderBanner();
      // Refusing is a legitimate answer, so the site stays usable while the
      // question is open. Announcing a dialog would promise focus trapping.
      const banner = screen.getByTestId("consent-banner");
      expect(banner.tagName).toBe("SECTION");
      expect(banner).toHaveAttribute("role", "region");
      expect(screen.getByRole("region", { name: "Your choice about cookies" })).toBeInTheDocument();
    });

    it("moves focus to the heading so the choice is reachable at once", () => {
      renderBanner();
      expect(screen.getByRole("heading", { name: "Your choice about cookies" })).toHaveFocus();
    });
  });
});

describe("ManageCookiesButton", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetConsentForTests();
  });

  afterEach(() => {
    __resetConsentForTests();
    window.localStorage.clear();
  });

  const renderButton = () =>
    render(
      <MemoryRouter>
        <ManageCookiesButton />
      </MemoryRouter>,
    );

  it("is available after a decision has been made", () => {
    acceptAll();
    renderButton();
    expect(screen.getByTestId("manage-cookies")).toBeInTheDocument();
  });

  it("opens the preferences dialog", async () => {
    acceptAll();
    renderButton();

    await userEvent.click(screen.getByTestId("manage-cookies"));
    expect(screen.getByTestId("consent-dialog")).toHaveAttribute("aria-modal", "true");
    expect(screen.getByTestId("consent-preferences")).toBeInTheDocument();
  });

  it("shows the choices currently in force", async () => {
    acceptAll();
    renderButton();

    await userEvent.click(screen.getByTestId("manage-cookies"));
    expect(screen.getByTestId("consent-toggle-analytics")).toBeChecked();
  });

  it("withdraws consent from the dialog", async () => {
    acceptAll();
    renderButton();

    await userEvent.click(screen.getByTestId("manage-cookies"));
    await userEvent.click(screen.getByTestId("consent-reject-all"));

    expect(isGranted("analytics")).toBe(false);
    expect(isGranted("errorTracking")).toBe(false);
  });

  it("closes once a decision is saved", async () => {
    acceptAll();
    renderButton();

    await userEvent.click(screen.getByTestId("manage-cookies"));
    await userEvent.click(screen.getByTestId("consent-reject-all"));

    expect(screen.queryByTestId("consent-dialog")).toBeNull();
  });

  it("closes without changing anything", async () => {
    acceptAll();
    renderButton();

    await userEvent.click(screen.getByTestId("manage-cookies"));
    await userEvent.click(screen.getByTestId("consent-dialog-close"));

    expect(screen.queryByTestId("consent-dialog")).toBeNull();
    expect(isGranted("analytics")).toBe(true);
  });
});
