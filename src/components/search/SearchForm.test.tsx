// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { addDays, todayIso } from "@/shared/date-utils";
import { SearchForm } from "./SearchForm";

const today = todayIso();
const initialValues = {
  origin: "SEA",
  destination: "JFK",
  departFrom: addDays(today, 10),
  departTo: addDays(today, 15),
};

function renderForm() {
  const onSearch = vi.fn();
  render(<SearchForm initialValues={initialValues} today={today} isSearching={false} onSearch={onSearch} />);
  return { onSearch, user: userEvent.setup() };
}

describe("SearchForm", () => {
  it("submits a valid search", async () => {
    const { onSearch, user } = renderForm();
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(onSearch).toHaveBeenCalledWith(initialValues);
  });

  it("shows an error and doesn't submit when origin and destination match", async () => {
    const { onSearch, user } = renderForm();
    await user.selectOptions(screen.getByLabelText("To"), "SEA");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(screen.getByText("Choose a different destination")).toBeInTheDocument();
    expect(screen.getByLabelText("To")).toHaveAttribute("aria-invalid", "true");
    expect(onSearch).not.toHaveBeenCalled();
  });

  it("swaps origin and destination", async () => {
    const { onSearch, user } = renderForm();
    await user.click(screen.getByRole("button", { name: "Swap origin and destination" }));
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(onSearch).toHaveBeenCalledWith({ ...initialValues, origin: "JFK", destination: "SEA" });
  });
});
