import { http, HttpResponse, delay } from "msw";

let profileLanguage: string | undefined;

export const profileHandlers = [
  // GET /api/profile
  http.get("**/api/profile", async () => {
    await delay(150);
    return HttpResponse.json({ language: profileLanguage });
  }),

  // PATCH /api/profile
  http.patch("**/api/profile", async ({ request }) => {
    await delay(150);

    try {
      const body = (await request.json()) as { language?: unknown } | null;
      if (body && typeof body.language === "string") {
        profileLanguage = body.language;
      }
      return HttpResponse.json({ language: profileLanguage });
    } catch {
      return new HttpResponse(null, { status: 400 });
    }
  }),
];
