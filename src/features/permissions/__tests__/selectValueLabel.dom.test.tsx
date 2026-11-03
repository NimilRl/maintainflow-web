/**
 * @vitest-environment jsdom
 * Guards the "raw role id in the Select trigger" bug: Base UI shows the raw value
 * unless <SelectValue> gets a render function that maps it to a label.
 */
import React from "react";
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

const roles = [{ id: "system-role-technician", name: "Technician" }];

function Harness({ value }: { value: string }) {
  return (
    <Select value={value} onValueChange={() => {}}>
      <SelectTrigger aria-label="Role">
        <SelectValue placeholder="Select a role">
          {(v: string | null) =>
            !v || v === "none" ? "No access" : (roles.find((r) => r.id === v)?.name ?? "Unknown role")
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">No access</SelectItem>
        <SelectItem value="system-role-technician">Technician</SelectItem>
      </SelectContent>
    </Select>
  );
}

afterEach(() => cleanup());

describe("role Select trigger label", () => {
  it("shows the role name, not the raw role id", () => {
    render(<Harness value="system-role-technician" />);
    expect(screen.getByRole("combobox", { name: "Role" }).textContent).toContain("Technician");
    expect(screen.queryByText("system-role-technician")).toBeNull();
  });
  it("shows No access for none", () => {
    render(<Harness value="none" />);
    expect(screen.getByRole("combobox", { name: "Role" }).textContent).toContain("No access");
  });
});
