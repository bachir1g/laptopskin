import test from "node:test";
import assert from "node:assert/strict";
import { normalizeAlgerianPhone, isValidAlgerianPhone, displayPhone } from "../../src/lib/phone.ts";

test("accepts local mobile formats 05/06/07", () => {
  assert.equal(normalizeAlgerianPhone("0551 23 45 67"), "+213551234567");
  assert.equal(normalizeAlgerianPhone("0661234567"), "+213661234567");
  assert.equal(normalizeAlgerianPhone("0770-11-22-33"), "+213770112233");
});

test("accepts international formats", () => {
  assert.equal(normalizeAlgerianPhone("+213 551 23 45 67"), "+213551234567");
  assert.equal(normalizeAlgerianPhone("00213551234567"), "+213551234567");
  assert.equal(normalizeAlgerianPhone("213551234567"), "+213551234567");
});

test("rejects invalid numbers", () => {
  assert.equal(isValidAlgerianPhone("0123456789"), false);
  assert.equal(isValidAlgerianPhone("0551234"), false);
  assert.equal(isValidAlgerianPhone("abc"), false);
  assert.equal(isValidAlgerianPhone(""), false);
  assert.equal(isValidAlgerianPhone("+33 6 12 34 56 78"), false);
});

test("display format", () => {
  assert.equal(displayPhone("+213551234567"), "0551 23 45 67");
});
