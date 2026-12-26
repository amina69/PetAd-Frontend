import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import i18n from "../../../i18n";
import { DateRangePicker } from "../DateRangePicker";

describe("DateRangePicker", () => {
  afterEach(async () => {
    await act(async () => {
      await i18n.changeLanguage("en");
    });
  });

  it("orders weekday headers from the active locale's first day of week", async () => {
    render(<DateRangePicker value={{}} onChange={vi.fn()} />);
    fireEvent.click(screen.getByLabelText("Toggle date calendar"));

    const weekdayLabels = () =>
      screen.getAllByTestId("calendar-weekday").map((cell) => cell.textContent);

    expect(weekdayLabels()[0]).toBe("Sun");

    await act(async () => {
      await i18n.changeLanguage("es");
    });

    expect(weekdayLabels()[0]).toBe("lun");
  });

  it("selects a range from the calendar", () => {
    const onChange = vi.fn();
    render(<DateRangePicker value={{}} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText("Toggle date calendar"));

    fireEvent.click(screen.getAllByRole("button", { name: /2026/ })[0] as HTMLElement);
    expect(onChange).toHaveBeenCalledWith({ from: expect.any(String) });
  });
});
