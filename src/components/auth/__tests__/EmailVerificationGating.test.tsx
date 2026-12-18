import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import InterestPage from "../../../pages/interestPage";
import { MessageComposer } from "../../../features/messaging/components/MessageComposer";

function setUnverifiedUser() {
  localStorage.setItem("auth_token", "token");
  localStorage.setItem(
    "petad_user",
    JSON.stringify({
      id: "user-1",
      email: "owner@example.com",
      fullName: "Owner",
      role: "USER",
      emailVerified: false,
    }),
  );
}

function renderComposer() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <MessageComposer conversationId="conversation-1" />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("email verification gating", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setUnverifiedUser();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("explains why adoption is blocked and links to verification", () => {
    render(
      <MemoryRouter initialEntries={["/interests"]}>
        <Routes>
          <Route path="/interests" element={<InterestPage />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /start adoption/i }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByText(/verify your email address to start an adoption/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /verify email/i })).toHaveAttribute(
      "href",
      "/verify-email",
    );
    expect(
      screen.getByRole("button", { name: /start adoption/i }),
    ).toBeInTheDocument();
  });

  it("blocks sending messages until the email is verified", () => {
    renderComposer();

    expect(
      screen.getByText(/verify your email address to send messages/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /verify email/i })).toHaveAttribute(
      "href",
      "/verify-email",
    );
    expect(screen.queryByLabelText("Message")).not.toBeInTheDocument();
  });

  it("allows actions when the user's email is verified", () => {
    localStorage.setItem(
      "petad_user",
      JSON.stringify({
        id: "user-1",
        email: "owner@example.com",
        fullName: "Owner",
        role: "USER",
        emailVerified: true,
      }),
    );
    renderComposer();
    expect(screen.getByLabelText("Message")).toBeInTheDocument();
  });
});
