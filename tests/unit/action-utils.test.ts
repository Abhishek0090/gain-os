import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/action-utils";

describe("safeRedirectPath", () => {
  it("allows same-origin relative paths", () => {
    expect(safeRedirectPath("/weight?range=1m")).toBe("/weight?range=1m");
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", undefined, 42])(
    "rejects %s",
    (value) => {
      expect(safeRedirectPath(value)).toBe("/dashboard");
    },
  );
});
