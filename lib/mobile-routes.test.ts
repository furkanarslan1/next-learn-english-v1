// Every top-level screen of the Expo app must be declared in the root layout's
// guarded groups. An undeclared screen is open to everyone, and Expo Router may
// choose it as the fallback when the expected screen is guarded (this once
// opened "Zorlandıklarım" instead of the welcome tour).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const APP = join(__dirname, "../mobile/src/app");

function screens(dir = APP, prefix = ""): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      // Groups like (tabs) are one screen; plain folders hold nested routes.
      return name.startsWith("(") ? [name] : screens(path, `${prefix}${name}/`);
    }
    if (!/\.tsx$/.test(name) || name.startsWith("_") || name.startsWith("+")) return [];
    return [prefix + name.replace(/(\.web)?\.tsx$/, "")];
  });
}

it("declares every root screen in the layout", () => {
  const layout = readFileSync(join(APP, "_layout.tsx"), "utf8");
  const declared = new Set([...layout.matchAll(/Stack\.Screen name="([^"]+)"/g)].map((m) => m[1]));
  expect(screens().filter((s) => !declared.has(s))).toEqual([]);
});
