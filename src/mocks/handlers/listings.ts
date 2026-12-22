/**
 * listings.ts — MSW handlers for pet listing endpoints.
 *
 * Public GET endpoints:  no Authorization header required.
 * Mutation endpoints:    return 401 when Authorization header is absent.
 */

import { http, HttpResponse } from "msw";
import dogImage from "../../assets/dog.png";
import dog1Image from "../../assets/dog_1.png";
import goldenRetrieverImage from "../../assets/golden_retriever.png";
import catImage from "../../assets/cat.png";
import cat1Image from "../../assets/cat_1.png";
import parrotImage from "../../assets/parrot.png";

const DEMO_RECOMMENDATIONS = [
  {
    id: "rec-1",
    name: "Bella",
    species: "Dog",
    category: "dog",
    breed: "German Shepherd",
    age: "4yrs old",
    location: "Mainland, Lagos Nigeria",
    imageUrl: dogImage,
  },
  {
    id: "rec-2",
    name: "Milo",
    species: "Cat",
    category: "cat",
    breed: "Tabby",
    age: "2yrs old",
    location: "Ikeja, Lagos Nigeria",
    imageUrl: cat1Image,
  },
  {
    id: "rec-3",
    name: "Kiwi",
    species: "Bird",
    category: "bird",
    breed: "Parrot",
    age: "1yr old",
    location: "Lekki, Lagos Nigeria",
    imageUrl: parrotImage,
  },
  {
    id: "rec-4",
    name: "Rex",
    species: "Dog",
    category: "dog",
    breed: "Golden Retriever",
    age: "3yrs old",
    location: "Abuja, Nigeria",
    imageUrl: goldenRetrieverImage,
  },
  {
    id: "rec-5",
    name: "Luna",
    species: "Cat",
    category: "cat",
    breed: "Persian",
    age: "4yrs old",
    location: "Mainland, Lagos Nigeria",
    imageUrl: catImage,
  },
  {
    id: "rec-6",
    name: "Max",
    species: "Dog",
    category: "dog",
    breed: "German Shepherd",
    age: "5yrs old",
    location: "Ikeja, Lagos Nigeria",
    imageUrl: dog1Image,
  },
];

const DEMO_LISTINGS = [
  {
    id: 1,
    name: "Pet For Adoption",
    species: "Dog",
    breed: "German Shepherd",
    age: "4yrs old",
    status: "Available",
    interests: 4,
    imageUrl: "/assets/dog.png",
    isPublic: true,
  },
  {
    id: 2,
    name: "Pet For Adoption",
    species: "Dog",
    breed: "German Shepherd",
    age: "4yrs old",
    status: "Pending Consent",
    interests: 2,
    imageUrl: "/assets/dog_1.png",
    isPublic: true,
  },
  {
    id: 3,
    name: "Pet For Adoption",
    species: "Dog",
    breed: "Golden Retriever",
    age: "3yrs old",
    status: "Available",
    interests: 1,
    imageUrl: "/assets/golden_retriever.png",
    isPublic: true,
  },
];

/** Returns true when the request carries a valid Bearer token. */
function isAuthorized(request: Request): boolean {
  const auth = request.headers.get("Authorization") ?? "";
  return auth.startsWith("Bearer ") && auth.length > 7;
}

export const listingsHandlers = [
  // ── PUBLIC: list all pet listings (no auth required) ─────────────────────
  http.get("/api/listings", () => {
    return HttpResponse.json({ data: DEMO_LISTINGS });
  }),

  http.get("/api/listings/recommended", ({ request }) => {
    const url = new URL(request.url);
    const petId = url.searchParams.get("petId");
    const requestedLimit = Number(url.searchParams.get("limit") ?? "8");
    const limit =
      Number.isFinite(requestedLimit) && requestedLimit > 0
        ? Math.min(Math.floor(requestedLimit), DEMO_RECOMMENDATIONS.length)
        : 8;
    const items = DEMO_RECOMMENDATIONS.filter((pet) => pet.id !== petId).slice(0, limit);
    return HttpResponse.json({ data: items });
  }),

  // ── PUBLIC: get a single pet listing (no auth required) ──────────────────
  http.get("/api/listings/:id", ({ params }) => {
    const listing = DEMO_LISTINGS.find((l) => l.id === Number(params.id));
    if (!listing) {
      return HttpResponse.json({ message: "Listing not found" }, { status: 404 });
    }
    return HttpResponse.json({ data: listing });
  }),

  // ── PROTECTED: express interest (auth required) ───────────────────────────
  http.post("/api/listings/:id/interest", ({ request }) => {
    if (!isAuthorized(request)) {
      return HttpResponse.json(
        { message: "Authentication required to express interest.", code: "UNAUTHORIZED" },
        { status: 401 },
      );
    }
    return HttpResponse.json({ success: true });
  }),

  // ── PROTECTED: add to favourites (auth required) ─────────────────────────
  http.post("/api/listings/:id/favourite", ({ request }) => {
    if (!isAuthorized(request)) {
      return HttpResponse.json(
        { message: "Authentication required to save favourites.", code: "UNAUTHORIZED" },
        { status: 401 },
      );
    }
    return HttpResponse.json({ success: true });
  }),

  // ── PROTECTED: create a new listing (auth required) ──────────────────────
  http.post("/api/listings", ({ request }) => {
    if (!isAuthorized(request)) {
      return HttpResponse.json(
        { message: "Authentication required to create a listing.", code: "UNAUTHORIZED" },
        { status: 401 },
      );
    }
    return HttpResponse.json({ success: true, id: 99 }, { status: 201 });
  }),

  // ── PROTECTED: update a listing (auth required) ───────────────────────────
  http.put("/api/listings/:id", ({ request }) => {
    if (!isAuthorized(request)) {
      return HttpResponse.json(
        { message: "Authentication required to update a listing.", code: "UNAUTHORIZED" },
        { status: 401 },
      );
    }
    return HttpResponse.json({ success: true });
  }),

  // ── PROTECTED: delete a listing (auth required) ───────────────────────────
  http.delete("/api/listings/:id", ({ request }) => {
    if (!isAuthorized(request)) {
      return HttpResponse.json(
        { message: "Authentication required to delete a listing.", code: "UNAUTHORIZED" },
        { status: 401 },
      );
    }
    return HttpResponse.json({ success: true });
  }),
];
