import test from "node:test";
import assert from "node:assert/strict";
import { colorFamilies } from "../../src/lib/colors.ts";
import { formatDZD } from "../../src/lib/money.ts";

test("color families from palettes", () => {
  assert.ok(colorFamilies(["#0B0E12"]).includes("dark"));
  assert.ok(colorFamilies(["#F3EEE3"]).includes("light"));
  assert.ok(colorFamilies(["#C6F135"]).includes("lime"));
  assert.ok(colorFamilies(["#5B2EFF"]).includes("purple"));
  assert.ok(colorFamilies(["#FF2E88"]).includes("pink"));
  assert.ok(colorFamilies(["#18E0C0"]).includes("teal"));
  assert.ok(colorFamilies(["#2B4BFF"]).includes("blue"));
  assert.ok(colorFamilies(["#D98E55"]).includes("orange"));
});

test("DZD formatting per locale", () => {
  assert.ok(formatDZD(2500, "fr").includes("2"));
  assert.ok(formatDZD(2500, "fr").endsWith("DA"));
  assert.ok(formatDZD(2500, "ar").endsWith("دج"));
  assert.ok(formatDZD(2500, "en").endsWith("DZD"));
});
