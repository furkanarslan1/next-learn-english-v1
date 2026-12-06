import { describe, expect, it } from "vitest";
import { isUnreachable } from "./fetch";

describe("isUnreachable", () => {
  it("detects network failures", () => {
    expect(isUnreachable({ name: "AuthRetryableFetchError", status: 0 })).toBe(true);
    expect(isUnreachable({ status: 0 })).toBe(true);
  });

  it("does not treat real auth answers as network failures", () => {
    expect(isUnreachable({ name: "AuthApiError", status: 400 })).toBe(false);
    expect(isUnreachable(null)).toBe(false);
  });
});
