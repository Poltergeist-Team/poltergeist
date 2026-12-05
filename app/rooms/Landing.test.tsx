import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { AnalysisProvider } from "@/session/AnalysisProvider";
import { Landing } from "./Landing";
import { describe, it, expect, vi } from "vitest";

// Mock heavy components to avoid canvas/WebGL issues
vi.mock("@/parts/frame/HeroVisual", () => ({ HeroVisual: () => null }));
vi.mock("@/parts/upload/SummoningOverlay", () => ({
  SummoningOverlay: () => null,
}));

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <MemoryRouter>
      <AnalysisProvider>{children}</AnalysisProvider>
    </MemoryRouter>
  );
}

describe("Landing - Tab Control", () => {
  it("tab control switches views and sets aria-selected", async () => {
    const user = userEvent.setup();
    render(<Landing />, { wrapper: Wrapper });

    // Initial: Log file tab selected
    const logTab = screen.getByRole("tab", { name: /log file/i });
    const stellarTab = screen.getByRole("tab", { name: /stellar account/i });

    expect(logTab).toHaveAttribute("aria-selected", "true");
    expect(stellarTab).toHaveAttribute("aria-selected", "false");

    // Click Stellar tab
    await user.click(stellarTab);

    // After click: Stellar tab selected
    expect(logTab).toHaveAttribute("aria-selected", "false");
    expect(stellarTab).toHaveAttribute("aria-selected", "true");
  });

  it("arrow keys move between tabs", async () => {
    const user = userEvent.setup();
    render(<Landing />, { wrapper: Wrapper });

    const logTab = screen.getByRole("tab", { name: /log file/i });
    const stellarTab = screen.getByRole("tab", { name: /stellar account/i });

    // Focus Log tab, press ArrowRight
    await user.click(logTab);
    await user.keyboard("{ArrowRight}");
    expect(stellarTab).toHaveAttribute("aria-selected", "true");

    // Focus Stellar tab, press ArrowLeft
    await user.click(stellarTab);
    await user.keyboard("{ArrowLeft}");
    expect(logTab).toHaveAttribute("aria-selected", "true");
  });
});
