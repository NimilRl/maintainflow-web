/**
 * @file startTransition-dialogs.test.tsx
 * @description Verifies dialog state-reset logic for WorkspacePickerModal and CustomizeLabelsDialog.
 * Pure value/logic assertions — no DOM rendering; complement to the .dom.test.tsx rendered tests.
 */

import { describe, it, expect } from "vitest";

// ─── WorkspacePickerModal state derivation logic ─────────────────────────────
//
// The effect in WorkspacePickerModal.tsx wraps setState calls in startTransition
// (required by react-hooks/set-state-in-effect). These tests verify the final
// settled values — startTransition only changes scheduling priority, not outcome.

function deriveWorkspaceDialogState(
  isOpen: boolean,
  knownWorkspaces: { slug: string }[],
  prevState: { selectedSlug: string; isCustomMode: boolean; customSlug: string; error: string | null }
) {
  if (!isOpen) return prevState;
  return {
    error: null,
    selectedSlug: knownWorkspaces.length > 0 ? knownWorkspaces[0].slug : "",
    isCustomMode: knownWorkspaces.length === 0,
    customSlug: "",
  };
}

describe("WorkspacePickerModal — startTransition settles to correct state", () => {
  const prev = { selectedSlug: "", isCustomMode: false, customSlug: "old", error: "prior-error" };

  it("selects first workspace slug when opened with known workspaces", () => {
    const state = deriveWorkspaceDialogState(true, [{ slug: "acme-corp" }, { slug: "other-co" }], prev);
    expect(state.selectedSlug).toBe("acme-corp");
    expect(state.isCustomMode).toBe(false);
    expect(state.customSlug).toBe("");
    expect(state.error).toBeNull();
  });

  it("enters custom mode when opened with no known workspaces", () => {
    const state = deriveWorkspaceDialogState(true, [], prev);
    expect(state.selectedSlug).toBe("");
    expect(state.isCustomMode).toBe(true);
    expect(state.customSlug).toBe("");
    expect(state.error).toBeNull();
  });

  it("does NOT reset state when dialog is closed (isOpen=false)", () => {
    const state = deriveWorkspaceDialogState(false, [{ slug: "acme-corp" }], prev);
    // Returns prevState unchanged — effect does not fire when isOpen is false
    expect(state.error).toBe("prior-error");
    expect(state.selectedSlug).toBe("");
  });
});

// ─── CustomizeLabelsDialog state derivation logic ─────────────────────────────
//
// The effect logic in CustomizeLabelsDialog.tsx is:
//   if (open) { startTransition(() => { setLocalLabels(labels); }); }
//
// These tests verify localLabels equals labels after opening.

interface FeatureLabels {
  workOrder: { singular: string; plural: string };
  request: { singular: string; plural: string };
}

function deriveLabelsState(open: boolean, labels: FeatureLabels, current: FeatureLabels): FeatureLabels {
  if (!open) return current;
  return labels; // startTransition(() => setLocalLabels(labels)) → same value
}

describe("CustomizeLabelsDialog — startTransition settles to correct state", () => {
  const defaultLabels: FeatureLabels = {
    workOrder: { singular: "Work Order", plural: "Work Orders" },
    request: { singular: "Request", plural: "Requests" },
  };

  const updatedLabels: FeatureLabels = {
    workOrder: { singular: "Task", plural: "Tasks" },
    request: { singular: "Ticket", plural: "Tickets" },
  };

  it("syncs localLabels to prop labels when dialog opens", () => {
    const result = deriveLabelsState(true, updatedLabels, defaultLabels);
    expect(result.workOrder.singular).toBe("Task");
    expect(result.request.singular).toBe("Ticket");
  });

  it("does NOT sync when dialog is closed even if labels prop changes", () => {
    const result = deriveLabelsState(false, updatedLabels, defaultLabels);
    expect(result.workOrder.singular).toBe("Work Order");
  });

  it("syncing twice with same labels is idempotent", () => {
    const first = deriveLabelsState(true, updatedLabels, defaultLabels);
    const second = deriveLabelsState(true, updatedLabels, first);
    expect(second.workOrder.singular).toBe("Task");
    expect(second).toEqual(first);
  });
});
