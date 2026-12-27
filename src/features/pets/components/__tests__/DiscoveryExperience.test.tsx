import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PetListingSection } from "../../../../components/home/PetListingSection";
import { LocationInput } from "../LocationInput";
import {
  parseSavedSearches,
  SAVED_SEARCHES_STORAGE_KEY,
} from "../../hooks/useSavedSearches";

function renderDiscovery(initialEntry = "/home") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <PetListingSection />
    </MemoryRouter>,
  );
}

describe("discovery experience", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("hydrates filters from the URL and keeps them in the URL after a change", async () => {
    renderDiscovery("/home?location=Ikeja&category=dog&radius=25&latitude=6.60&longitude=3.30");

    expect(screen.getByLabelText("Filter by location")).toHaveValue("Ikeja");
    expect(screen.getByLabelText("Search radius")).toHaveValue("25");
    expect(screen.getByRole("button", { name: "Category: Dog" })).toBeInTheDocument();
    expect(screen.getByText("2 pets")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Filter by location"), {
      target: { value: "Abuja" },
    });

    await waitFor(() => {
      expect(window.location.search).toContain("location=Abuja");
    });
    expect(window.location.search).toContain("category=dog");
    expect(window.location.search).toContain("radius=25");
  });

  it("sorts the discovery results by age without mutating the source order", async () => {
    renderDiscovery();

    const sort = screen.getByLabelText("Sort pets by");
    fireEvent.change(sort, { target: { value: "oldest" } });

    const cards = screen.getAllByText(/, \d+(?:yrs|yr) old$/);
    expect(cards[0]).toHaveTextContent("Parrot, Cockatoo, 5yrs old");
    expect(cards.at(-1)).toHaveTextContent("Parrot, macaw, 1yr old");

    fireEvent.change(sort, { target: { value: "newest" } });
    await waitFor(() => {
      expect(screen.getAllByText(/, \d+(?:yrs|yr) old$/)[0]).toHaveTextContent(
        "Dog, German Shepard, 4yrs old",
      );
    });
  });

  it("reports a denied geolocation request and clears coordinates", () => {
    const onCoordinatesChange = vi.fn();
    const getCurrentPosition = vi.fn((_success, failure) => {
      failure({ code: 1 });
    });
    vi.stubGlobal("navigator", {
      ...navigator,
      geolocation: { getCurrentPosition },
    });

    render(
      <LocationInput
        location=""
        radius={10}
        onLocationChange={vi.fn()}
        onRadiusChange={vi.fn()}
        onCoordinatesChange={onCoordinatesChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Use my location" }));

    expect(getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      expect.objectContaining({ enableHighAccuracy: false }),
    );
    expect(onCoordinatesChange).toHaveBeenCalledWith(null);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Location access was declined. Enter a city or area instead.",
    );
  });

  it("drops invalid saved-search parameters while preserving valid discovery filters", () => {
    window.localStorage.setItem(
      SAVED_SEARCHES_STORAGE_KEY,
      JSON.stringify([
        {
          id: "legacy",
          name: "Legacy search",
          createdAt: 1,
          params: {
            location: "  Ikeja  ",
            category: "rabbit",
            radius: 999,
            latitude: 6.6,
            longitude: 3.3,
            unexpected: "discard me",
          },
        },
      ]),
    );

    expect(parseSavedSearches(window.localStorage.getItem(SAVED_SEARCHES_STORAGE_KEY))).toEqual([
      {
        id: "legacy",
        name: "Legacy search",
        createdAt: 1,
        params: { location: "Ikeja", latitude: 6.6, longitude: 3.3 },
      },
    ]);
  });
});
