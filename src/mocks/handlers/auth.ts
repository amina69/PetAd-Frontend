import { http, HttpResponse, delay } from "msw";
import { logger } from "../../lib/logger";

interface RegisteredUser {
  email: string;
  fullName: string;
  nin: string;
  password: string;
  id: string;
  emailVerified: boolean;
}

interface VerificationTokenRecord {
  email: string;
  expiresAt: number;
}

const VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

const registeredUsers: RegisteredUser[] = [];
const resetTokens: Map<string, string> = new Map();
const verificationTokens: Map<string, VerificationTokenRecord> = new Map();

export function resetAuthMock(): void {
  registeredUsers.length = 0;
  resetTokens.clear();
  verificationTokens.clear();
}

export function issueVerificationToken(email: string): string {
  const token = `verify-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  verificationTokens.set(token, {
    email,
    expiresAt: Date.now() + VERIFICATION_TOKEN_TTL_MS,
  });
  return token;
}

export function getVerificationTokenForEmail(email: string): string | null {
  for (const [token, record] of verificationTokens) {
    if (record.email === email) return token;
  }
  return null;
}

export function expireVerificationToken(email: string): void {
  for (const record of verificationTokens.values()) {
    if (record.email === email) {
      record.expiresAt = Date.now() - 1000;
    }
  }
}

function verifyToken(token: string | null | undefined) {
  if (!token) {
    return HttpResponse.json(
      { message: "Verification token is required." },
      { status: 400 },
    );
  }

  const record = verificationTokens.get(token);
  if (!record) {
    return HttpResponse.json(
      { message: "This verification link is invalid." },
      { status: 400 },
    );
  }

  if (record.expiresAt <= Date.now()) {
    return HttpResponse.json(
      { message: "This verification link has expired." },
      { status: 410 },
    );
  }

  const user = registeredUsers.find((candidate) => candidate.email === record.email);
  if (user) {
    user.emailVerified = true;
  }
  verificationTokens.delete(token);

  return HttpResponse.json({ message: "Email verified successfully." });
}

export const authHandlers = [
  // POST /api/auth/register
  http.post("/api/auth/register", async ({ request }) => {
    await delay(400);

    const body = (await request.json()) as {
      email?: string;
      fullName?: string;
      nin?: string;
      password?: string;
    };

    if (!body.email || !body.fullName || !body.nin || !body.password) {
      return HttpResponse.json(
        { message: "All fields are required" },
        { status: 400 }
      );
    }

    const exists = registeredUsers.some((u) => u.email === body.email);
    if (exists) {
      return HttpResponse.json(
        { message: "An account with this email already exists" },
        { status: 409 }
      );
    }

    registeredUsers.push({
      id: `user-${Date.now()}`,
      email: body.email,
      fullName: body.fullName,
      nin: body.nin,
      password: body.password,
      emailVerified: false,
    });

    return new HttpResponse(null, { status: 201 });
  }),

  // POST /api/auth/login
  http.post("/api/auth/login", async ({ request }) => {
    await delay(400);

    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    if (!body.email || !body.password) {
      return HttpResponse.json(
        { message: "Email and password are required" },
        { status: 400 }
      );
    }

    const user = registeredUsers.find(
      (u) => u.email === body.email && u.password === body.password
    );

    if (!user) {
      return HttpResponse.json(
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    return HttpResponse.json({
      token: `mock-token-${user.id}`,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: "USER",
        emailVerified: user.emailVerified,
      },
    });
  }),

  http.post("/api/auth/resend-verification", async ({ request }) => {
    await delay(300);

    const body = (await request.json().catch(() => ({}))) as { email?: string };
    let email = body.email;

    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.replace(/^Bearer\s+/i, "");
    if (!email && token?.startsWith("mock-token-")) {
      const id = token.slice("mock-token-".length);
      email = registeredUsers.find((user) => user.id === id)?.email;
    }

    if (!email) {
      email = registeredUsers[0]?.email;
    }

    if (email) {
      const verificationToken = issueVerificationToken(email);
      logger.debug(`[MSW] Verification token issued: ${verificationToken}`);
    }

    return HttpResponse.json({
      message: "Verification email sent. Please check your inbox.",
    });
  }),

  http.post("/api/auth/verify-email", async ({ request }) => {
    await delay(300);
    const body = (await request.json().catch(() => ({}))) as { token?: string };
    return verifyToken(body.token);
  }),

  http.get("/api/auth/verify-email", async ({ request }) => {
    await delay(300);
    const url = new URL(request.url);
    return verifyToken(url.searchParams.get("token"));
  }),

  // POST /api/auth/request-password-reset
  http.post("/api/auth/request-password-reset", async ({ request }) => {
    await delay(600);

    const body = (await request.json()) as { email?: string };

    if (!body.email) {
      return HttpResponse.json(
        { message: "Email is required" },
        { status: 400 },
      );
    }

    const token = `reset-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    resetTokens.set(token, body.email);

    logger.debug(`[MSW] Password reset token issued: ${token}`);

    return HttpResponse.json({
      message: "If an account with that email exists, a reset link has been sent.",
    });
  }),

  // POST /api/auth/reset-password
  http.post("/api/auth/reset-password", async ({ request }) => {
    await delay(600);

    const body = (await request.json()) as {
      token?: string;
      password?: string;
    };

    if (!body.token || !body.password) {
      return HttpResponse.json(
        { message: "Token and password are required" },
        { status: 400 },
      );
    }

    if (!resetTokens.has(body.token)) {
      return HttpResponse.json(
        { message: "Invalid or expired reset token" },
        { status: 400 },
      );
    }

    const email = resetTokens.get(body.token)!;

    const user = registeredUsers.find((u) => u.email === email);
    if (user) {
      user.password = body.password;
    }

    resetTokens.delete(body.token);

    return HttpResponse.json({
      message: "Password has been reset successfully.",
    });
  }),
];
