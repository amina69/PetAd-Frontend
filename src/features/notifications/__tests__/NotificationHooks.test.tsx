import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MockWebSocket } from "../../../test/mockWebSocket";
import {
  useNotificationSocket,
  type UseNotificationSocketOptions,
} from "../hooks/useNotificationSocket";

const SOCKET_URL = "ws://localhost/api/ws/notifications";

function renderSocket(overrides: Partial<UseNotificationSocketOptions> = {}) {
  const options: UseNotificationSocketOptions = {
    url: SOCKET_URL,
    WebSocketImpl: MockWebSocket,
    maxRetries: 5,
    baseDelayMs: 1000,
    maxDelayMs: 30_000,
    jitter: 0,
    reconnectOnFocus: false,
    ...overrides,
  };
  return renderHook(() => useNotificationSocket(options));
}

/** Drops the current socket abnormally (as a network failure would). */
function dropConnection() {
  act(() => {
    MockWebSocket.latest().close(1006, "network error");
  });
}

describe("Notification hooks: C4 reconnect logic", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    MockWebSocket.reset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("backs off exponentially between consecutive reconnect attempts", () => {
    const { result } = renderSocket();

    act(() => {
      MockWebSocket.latest().open();
    });
    expect(result.current.connectionState).toBe("connected");

    // Attempt n is scheduled after base * 2^(n-1): 1s, 2s, 4s.
    const expectedDelays = [1000, 2000, 4000];
    expectedDelays.forEach((delay, index) => {
      dropConnection();

      expect(result.current.connectionState).toBe("reconnecting");
      expect(result.current.reconnectAttempts).toBe(index + 1);

      const socketsBefore = MockWebSocket.instances.length;

      // Nothing happens just before the backoff window elapses...
      act(() => {
        vi.advanceTimersByTime(delay - 1);
      });
      expect(MockWebSocket.instances).toHaveLength(socketsBefore);

      // ...and a new socket is opened exactly when it does.
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(MockWebSocket.instances).toHaveLength(socketsBefore + 1);
    });
  });

  it("caps the backoff delay at maxDelayMs", () => {
    renderSocket({ baseDelayMs: 1000, maxDelayMs: 1500 });

    act(() => {
      MockWebSocket.latest().open();
    });

    // First retry: 1000ms.
    dropConnection();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(MockWebSocket.instances).toHaveLength(2);

    // Second retry would be 2000ms uncapped, but is capped to 1500ms.
    dropConnection();
    act(() => {
      vi.advanceTimersByTime(1499);
    });
    expect(MockWebSocket.instances).toHaveLength(2);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(MockWebSocket.instances).toHaveLength(3);
  });

  it("adds jitter on top of the exponential delay", () => {
    renderSocket({ jitter: 0.5, random: () => 1 });

    act(() => {
      MockWebSocket.latest().open();
    });

    // 1000ms base + (1 * 0.5 * 1000ms) jitter = 1500ms.
    dropConnection();
    act(() => {
      vi.advanceTimersByTime(1499);
    });
    expect(MockWebSocket.instances).toHaveLength(1);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(MockWebSocket.instances).toHaveLength(2);
  });

  it("resets the retry counter after a successful reconnect", () => {
    const { result } = renderSocket();

    act(() => {
      MockWebSocket.latest().open();
    });

    dropConnection();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    dropConnection();
    expect(result.current.reconnectAttempts).toBe(2);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    act(() => {
      MockWebSocket.latest().open();
    });

    expect(result.current.connectionState).toBe("connected");
    expect(result.current.reconnectAttempts).toBe(0);

    // The next drop starts the backoff from the base delay again.
    dropConnection();
    expect(result.current.reconnectAttempts).toBe(1);
    const socketsBefore = MockWebSocket.instances.length;
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(MockWebSocket.instances).toHaveLength(socketsBefore + 1);
  });

  it("gives up after exhausting the retry budget and stops creating sockets", () => {
    const { result } = renderSocket({ maxRetries: 2 });

    act(() => {
      MockWebSocket.latest().open();
    });

    dropConnection();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    dropConnection();
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    dropConnection();

    expect(result.current.connectionState).toBe("given-up");
    expect(result.current.hasGivenUp).toBe(true);

    const socketsAfterGivingUp = MockWebSocket.instances.length;
    act(() => {
      vi.advanceTimersByTime(120_000);
    });
    expect(MockWebSocket.instances).toHaveLength(socketsAfterGivingUp);
  });

  it("does not reconnect when the hook unmounts while a retry is pending", () => {
    const { unmount } = renderSocket();

    act(() => {
      MockWebSocket.latest().open();
    });
    dropConnection();

    unmount();

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(MockWebSocket.instances).toHaveLength(1);
  });
});
