import type { ReactNode } from "react";
import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NotificationCentreDropdown } from "../../../components/notifications/NotificationCentreDropdown";
import { NotificationSocketProvider } from "../../../context/NotificationSocketContext";

type ConnectionState = "connected" | "reconnecting" | "disconnected";

function renderDropdown(initialState: ConnectionState) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <NotificationSocketProvider initialState={initialState} enabled={false}>
        <MemoryRouter>{children}</MemoryRouter>
      </NotificationSocketProvider>
    </QueryClientProvider>
  );
  return render(<NotificationCentreDropdown />, { wrapper });
}

describe("Notification Components Suite", () => {
  it("renders the notification centre bell trigger", () => {
    renderDropdown("connected");

    expect(screen.getByTestId("bell-button")).toBeInTheDocument();
  });

  it("shows no connection banner while the socket is connected", () => {
    renderDropdown("connected");
    fireEvent.click(screen.getByTestId("bell-button"));

    expect(screen.queryByTestId("connection-banner")).not.toBeInTheDocument();
  });

  it("surfaces the reconnecting state from the C4 reconnect logic", () => {
    renderDropdown("reconnecting");
    fireEvent.click(screen.getByTestId("bell-button"));

    expect(screen.getByTestId("connection-banner")).toHaveTextContent(/reconnecting/i);
    expect(screen.queryByTestId("reconnect-button")).not.toBeInTheDocument();
  });

  it("offers a manual reconnect once the socket is disconnected", () => {
    renderDropdown("disconnected");
    fireEvent.click(screen.getByTestId("bell-button"));

    expect(screen.getByTestId("connection-banner")).toHaveTextContent(/disconnected/i);
    expect(screen.getByTestId("reconnect-button")).toBeInTheDocument();
  });
});
