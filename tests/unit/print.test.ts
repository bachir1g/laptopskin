import test from "node:test";
import assert from "node:assert/strict";
import { toMm, fromMm, pxForMm, mmForPx, validateArtwork, buildPrintSpec } from "../../src/lib/print.ts";

test("unit conversions between mm, cm, in and px", () => {
  assert.equal(toMm(1, "in"), 25.4);
  assert.equal(toMm(2.54, "cm"), 25.4);
  assert.equal(toMm(300, "px"), 25.4);
  assert.ok(Math.abs(fromMm(25.4, "px") - 300) < 1e-9);
  assert.equal(pxForMm(25.4), 300);
  assert.ok(Math.abs(mmForPx(300) - 25.4) < 1e-9);
});

const spec = buildPrintSpec({
  templateId: 1,
  templateVersion: "1",
  templateStatus: "provisional",
  templateSource: "test",
  coverage: { coverage: "top_lid", is_available: 1, artwork_width_mm: 300, artwork_height_mm: 200, bleed_mm: 2, safe_margin_mm: 3, tolerance_mm: 0.5 },
  materialName: "Mat",
  finish: "matte",
})!;

test("print spec keeps finished, artwork, safe zone and bleed separate", () => {
  assert.equal(spec.finishedWidthMm, 300);
  assert.equal(spec.artworkWidthMm, 304);
  assert.equal(spec.artworkHeightMm, 204);
  assert.equal(spec.safeWidthMm, 294);
  assert.equal(spec.requiredPxWidth, pxForMm(304));
  assert.equal(spec.dpi, 300);
});

test("validateArtwork: 300 DPI file accepted", () => {
  const v = validateArtwork(
    { kind: "png", mime: "image/png", widthPx: pxForMm(304), heightPx: pxForMm(204), hasAlpha: false, sizeBytes: 1000 },
    spec,
  );
  assert.equal(v.ok, true);
  assert.equal(v.effectiveDpi, 300);
});

test("validateArtwork: low resolution rejected", () => {
  const v = validateArtwork(
    { kind: "jpeg", mime: "image/jpeg", widthPx: 600, heightPx: 400, hasAlpha: false, sizeBytes: 1000 },
    spec,
  );
  assert.equal(v.ok, false);
  assert.ok(v.errors.includes("resolution_too_low"));
});

test("validateArtwork: too small rejected", () => {
  const v = validateArtwork(
    { kind: "png", mime: "image/png", widthPx: pxForMm(200), heightPx: pxForMm(150), hasAlpha: false, sizeBytes: 1000 },
    spec,
  );
  assert.equal(v.ok, false);
  assert.ok(v.errors.includes("artwork_too_small"));
});

test("validateArtwork: transparency is a warning", () => {
  const v = validateArtwork(
    { kind: "png", mime: "image/png", widthPx: pxForMm(304), heightPx: pxForMm(204), hasAlpha: true, sizeBytes: 1000 },
    spec,
  );
  assert.equal(v.ok, true);
  assert.ok(v.warnings.includes("transparency_flatten"));
});

test("unavailable coverage yields no spec", () => {
  const s = buildPrintSpec({
    templateId: 1,
    templateVersion: "1",
    templateStatus: "pending",
    templateSource: null,
    coverage: { coverage: "palm_rest", is_available: 0, artwork_width_mm: null, artwork_height_mm: null, bleed_mm: 2, safe_margin_mm: 3, tolerance_mm: 0.5 },
    materialName: "Mat",
    finish: "matte",
  });
  assert.equal(s, null);
});
