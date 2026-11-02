// @vitest-environment jsdom
/**
 * @file startTransition-dialogs.dom.test.tsx
 * @description Rendered component tests for WorkspacePickerModal and CustomizeLabelsDialog.
 * Verifies: open → correct initial state; close → reopen → effect re-fires and state re-syncs.
 */

import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act, waitFor } from "@testing-library/react";
import { WorkspacePickerModal } from "../components/WorkspacePickerModal";

// Suppress jsdom missing APIs
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Object.defineProperty(global, "PointerEvent", {
  value: class extends MouseEvent {},
  writable: true,
});
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }),
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/",
}));

// ─── WorkspacePickerModal ──────────────────────────────────────────────────

const workspaces = [
  { slug: "acme-corp", name: "Acme Corp", tenantId: "t1" },
  { slug: "other-co", name: "Other Co", tenantId: "t2" },
];

describe("WorkspacePickerModal — rendered open/close/reopen", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows both workspaces and selects first when opened", async () => {
    const { rerender } = render(
      <WorkspacePickerModal
        isOpen={false}
        onOpenChange={vi.fn()}
        email="user@example.com"
        knownWorkspaces={workspaces}
        onSelectWorkspace={vi.fn()}
      />
    );

    await act(async () => {
      rerender(
        <WorkspacePickerModal
          isOpen={true}
          onOpenChange={vi.fn()}
          email="user@example.com"
          knownWorkspaces={workspaces}
          onSelectWorkspace={vi.fn()}
        />
      );
    });

    await waitFor(() => {
      // First workspace name and slug visible
      expect(screen.getAllByText("Acme Corp").length).toBeGreaterThan(0);
      expect(screen.getAllByText("acme-corp").length).toBeGreaterThan(0);
      // First workspace button has the selected ring class
      const buttons = screen.getAllByRole("button").filter(
        (b) => b.textContent?.includes("acme-corp")
      );
      expect(buttons.length).toBeGreaterThan(0);
      expect(buttons[0].className).toContain("ring-1");
    });
  });

  it("enters custom mode with empty input when opened with no workspaces", async () => {
    const { rerender } = render(
      <WorkspacePickerModal
        isOpen={false}
        onOpenChange={vi.fn()}
        email="user@example.com"
        knownWorkspaces={[]}
        onSelectWorkspace={vi.fn()}
      />
    );

    await act(async () => {
      rerender(
        <WorkspacePickerModal
          isOpen={true}
          onOpenChange={vi.fn()}
          email="user@example.com"
          knownWorkspaces={[]}
          onSelectWorkspace={vi.fn()}
        />
      );
    });

    await waitFor(() => {
      const input = screen.getAllByPlaceholderText(/acme-industrial/i)[0] as HTMLInputElement;
      expect(input.value).toBe("");
    });
  });

  it("close then reopen with new workspaces selects new first workspace", async () => {
    const { rerender } = render(
      <WorkspacePickerModal
        isOpen={true}
        onOpenChange={vi.fn()}
        email="user@example.com"
        knownWorkspaces={workspaces}
        onSelectWorkspace={vi.fn()}
      />
    );

    await waitFor(() => screen.getAllByText("Acme Corp"));

    // Close
    await act(async () => {
      rerender(
        <WorkspacePickerModal
          isOpen={false}
          onOpenChange={vi.fn()}
          email="user@example.com"
          knownWorkspaces={workspaces}
          onSelectWorkspace={vi.fn()}
        />
      );
    });

    // Reopen with a different workspace list
    const newWorkspaces = [{ slug: "beta-org", name: "Beta Org", tenantId: "t3" }];
    await act(async () => {
      rerender(
        <WorkspacePickerModal
          isOpen={true}
          onOpenChange={vi.fn()}
          email="user@example.com"
          knownWorkspaces={newWorkspaces}
          onSelectWorkspace={vi.fn()}
        />
      );
    });

    await waitFor(() => {
      const betaButtons = screen.getAllByRole("button").filter(
        (b) => b.textContent?.includes("beta-org")
      );
      expect(betaButtons.length).toBeGreaterThan(0);
      expect(betaButtons[0].className).toContain("ring-1");
    });
  });
});

// ─── CustomizeLabelsDialog ─────────────────────────────────────────────────

vi.mock("@/stores/featureFlagsStore", () => {
  const defaultLabels = {
    workOrder: { singular: "Work Order", plural: "Work Orders" },
    asset: { singular: "Asset", plural: "Assets" },
    location: { singular: "Location", plural: "Locations" },
    request: { singular: "Request", plural: "Requests" },
    part: { singular: "Part", plural: "Parts" },
    meter: { singular: "Meter", plural: "Meters" },
    team: { singular: "Team", plural: "Teams" },
    vendor: { singular: "Vendor", plural: "Vendors" },
  };
  return {
    useFeatureFlagsStore: vi.fn(() => ({
      labels: defaultLabels,
      updateLabel: vi.fn(),
      resetToDefaults: vi.fn(),
    })),
  };
});

vi.mock("sonner", () => ({ toast: { success: vi.fn(), info: vi.fn() } }));

import { CustomizeLabelsDialog } from "../../settings/components/CustomizeLabelsDialog";
import { useFeatureFlagsStore } from "@/stores/featureFlagsStore";

/** Radix may keep a previous dialog instance in the DOM during close animations.
 *  Find the Work Order input that has the expected value, retried by waitFor. */
function workOrderInputWithValue(expected: string): HTMLInputElement {
  const inputs = document.querySelectorAll<HTMLInputElement>('input[placeholder="Work Order"]');
  const match = Array.from(inputs).find(i => i.value === expected);
  if (!match) {
    const found = Array.from(inputs).map(i => i.value);
    throw new Error(`No Work Order input with value "${expected}". Found: ${JSON.stringify(found)}`);
  }
  return match;
}

describe("CustomizeLabelsDialog — rendered open/close/reopen", () => {
  const taskLabels = {
    workOrder: { singular: "Task", plural: "Tasks" },
    asset: { singular: "Asset", plural: "Assets" },
    location: { singular: "Location", plural: "Locations" },
    request: { singular: "Ticket", plural: "Tickets" },
    part: { singular: "Part", plural: "Parts" },
    meter: { singular: "Meter", plural: "Meters" },
    team: { singular: "Team", plural: "Teams" },
    vendor: { singular: "Vendor", plural: "Vendors" },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (useFeatureFlagsStore as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      labels: taskLabels,
      updateLabel: vi.fn(),
      resetToDefaults: vi.fn(),
    });
  });

  it("input values match store labels when opened", async () => {
    const { rerender } = render(
      <CustomizeLabelsDialog open={false} onOpenChange={vi.fn()} />
    );

    await act(async () => {
      rerender(<CustomizeLabelsDialog open={true} onOpenChange={vi.fn()} />);
    });

    await waitFor(() => {
      workOrderInputWithValue("Task"); // throws + retries if not yet visible
    });
  });

  it("close then reopen re-syncs to updated store labels", async () => {
    // Use a controlled wrapper so open/close flows through React state, giving act
    // a natural hook to flush all derived effects and state updates.
    let setOpenRef: (v: boolean) => void = vi.fn();

    function Wrapper() {
      const [open, setOpen] = React.useState(true);
      React.useLayoutEffect(() => { setOpenRef = setOpen; });
      return <CustomizeLabelsDialog open={open} onOpenChange={setOpen} />;
    }

    render(<Wrapper />);

    await waitFor(() => {
      workOrderInputWithValue("Task");
    });

    // Close — effect guard (open=false) prevents setLocalLabels
    await act(async () => { setOpenRef(false); });

    // Update mock while dialog is closed — component will pick this up on next render
    const jobCardLabels = { ...taskLabels, workOrder: { singular: "Job Card", plural: "Job Cards" } };
    (useFeatureFlagsStore as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      labels: jobCardLabels,
      updateLabel: vi.fn(),
      resetToDefaults: vi.fn(),
    });

    // Reopen — component re-renders, reads jobCardLabels, effect fires: setLocalLabels(jobCardLabels)
    await act(async () => { setOpenRef(true); });

    // workOrderInputWithValue throws if not found, waitFor retries until settled
    await waitFor(() => {
      workOrderInputWithValue("Job Card");
    });
  });
});
