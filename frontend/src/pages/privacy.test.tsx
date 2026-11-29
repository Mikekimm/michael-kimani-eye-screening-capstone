import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "@/test/render";

import { PRIVACY_UPDATED, PRIVACY_VERSION, PrivacyPage } from "./auth";

describe("PrivacyPage", () => {
  it("renders the version, the date, every section heading and a jump link to the terms", () => {
    renderWithProviders(<PrivacyPage />, { route: "/privacy" });
    expect(screen.getByRole("heading", { level: 1, name: "Privacy and terms of use" })).toBeInTheDocument();
    expect(screen.getByText(`Version ${PRIVACY_VERSION} · Last updated ${PRIVACY_UPDATED}`)).toBeInTheDocument();
    expect(PRIVACY_UPDATED).toBe("2026-11-16");

    const toc = screen.getByRole("navigation", { name: "On this page" });
    const links = within(toc).getAllByRole("link");
    for (const link of links) {
      const id = link.getAttribute("href")!.slice(1);
      const section = document.getElementById(id);
      expect(section, `section #${id}`).not.toBeNull();
      expect(within(section!).getByRole("heading", { level: 2 })).toHaveTextContent(link.textContent!);
    }
    expect(links.map((l) => l.textContent)).toEqual(expect.arrayContaining(["Terms of use", "How long data is kept", "Offline use"]));
    expect(within(toc).getByRole("link", { name: "Terms of use" })).toHaveAttribute("href", "#terms");
  });
});
