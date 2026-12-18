import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sanitizeEvent } from "../../../../lib/analytics";
import { server } from "../../../../mocks/server";
import {
  RecommendedPets,
  type RecommendedPetsProps,
} from "../RecommendedPets";

const originalSendBeacon = Object.getOwnPropertyDescriptor(
  navigator,
  "sendBeacon",
);

function renderRecommendedPets(props: RecommendedPetsProps = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<RecommendedPets {...props} />} />
          <Route
            path="/listings/:id"
            element={<div>Listing destination</div>}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("RecommendedPets", () => {
  let sendBeacon: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendBeacon = vi.fn();
    Object.defineProperty(navigator, "sendBeacon", {
      value: sendBeacon,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    if (originalSendBeacon) {
      Object.defineProperty(navigator, "sendBeacon", originalSendBeacon);
    } else {
      Reflect.deleteProperty(navigator, "sendBeacon");
    }
  });

  it("shows skeletons while loading and then renders a horizontal strip", async () => {
    renderRecommendedPets();

    expect(screen.getByTestId("recommended-pets-skeleton")).toBeInTheDocument();

    expect(
      await screen.findByTestId("recommended-pets-scroller"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("recommended-pets-skeleton")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(6);
    expect(screen.getByTestId("recommended-pet-rec-1")).toHaveAttribute(
      "href",
      "/listings/rec-1",
    );
  });

  it("uses the pet detail heading and tracks card clicks with an allow-listed event", async () => {
    vi.stubEnv("VITE_ENABLE_ANALYTICS", "true");
    vi.stubEnv("VITE_ANALYTICS_ENDPOINT", "https://collector.example.com/v1");
    renderRecommendedPets({ surface: "pet_detail", petId: "current" });

    expect(
      await screen.findByRole("heading", { name: "You may also like" }),
    ).toBeInTheDocument();

    fireEvent.click(await screen.findByTestId("recommended-pet-rec-1"));

    expect(sendBeacon).toHaveBeenCalledWith(
      "https://collector.example.com/v1/events",
      JSON.stringify({
        name: "recommendation_clicked",
        props: { petCategory: "dog", surface: "pet_detail" },
      }),
    );
  });

  it("does not send analytics when analytics consent is disabled", async () => {
    vi.stubEnv("VITE_ENABLE_ANALYTICS", "false");
    vi.stubEnv("VITE_ANALYTICS_ENDPOINT", "https://collector.example.com/v1");
    renderRecommendedPets();

    await screen.findByTestId("recommended-pet-rec-1");
    fireEvent.click(screen.getByTestId("recommended-pet-rec-1"));

    expect(sendBeacon).not.toHaveBeenCalled();
  });

  it("hides the strip when fewer than three recommendations are returned", async () => {
    server.use(
      http.get("/api/listings/recommended", () =>
        HttpResponse.json({
          data: [
            {
              id: "one",
              name: "One",
              category: "dog",
              breed: "Mix",
              age: "1yr",
              location: "Lagos",
              imageUrl: "/one.png",
            },
            {
              id: "two",
              name: "Two",
              category: "cat",
              breed: "Tabby",
              age: "2yrs",
              location: "Lagos",
              imageUrl: "/two.png",
            },
          ],
        }),
      ),
    );

    renderRecommendedPets();

    await waitFor(() => {
      expect(screen.queryByTestId("recommended-pets")).not.toBeInTheDocument();
    });
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("is keyboard operable and exposes visible scroll controls", async () => {
    renderRecommendedPets();
    const scroller = await screen.findByTestId("recommended-pets-scroller");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("aria-label", "Recommended pets scroller");

    const scrollBy = vi.fn();
    Object.defineProperty(scroller, "scrollBy", {
      value: scrollBy,
      configurable: true,
      writable: true,
    });

    fireEvent.keyDown(scroller, { key: "ArrowRight" });
    expect(scrollBy).toHaveBeenLastCalledWith({
      left: expect.any(Number),
      behavior: "smooth",
    });
    expect(scrollBy.mock.calls.at(-1)?.[0].left).toBeGreaterThan(0);

    fireEvent.keyDown(scroller, { key: "ArrowLeft" });
    expect(scrollBy.mock.calls.at(-1)?.[0].left).toBeLessThan(0);

    const previous = screen.getByRole("button", {
      name: "Scroll recommendations left",
    });
    const next = screen.getByRole("button", {
      name: "Scroll recommendations right",
    });
    expect(previous).toBeInTheDocument();
    expect(next).toBeEnabled();
    fireEvent.click(next);
    expect(scrollBy.mock.calls.at(-1)?.[0].left).toBeGreaterThan(0);
  });

  it("drops non-allow-listed recommendation analytics properties", () => {
    expect(
      sanitizeEvent("recommendation_clicked", {
        petCategory: "cat",
        surface: "dashboard",
        email: "owner@example.com",
      }),
    ).toEqual({
      name: "recommendation_clicked",
      props: { petCategory: "cat", surface: "dashboard" },
    });
  });
});
