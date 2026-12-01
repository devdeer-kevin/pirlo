import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_FORM_AGE_MS,
  MIN_FILL_MS,
  checkFormToken,
  hashIp,
  hourWindow,
  signFormToken,
} from "./spam.ts";

const SECRET = "test-secret";
const T0 = 1_796_000_000_000;

test("Token: gültig nach der Mindestausfüllzeit", () => {
  const token = signFormToken(SECRET, T0);
  assert.equal(checkFormToken(SECRET, token, T0 + MIN_FILL_MS), "ok");
  assert.equal(checkFormToken(SECRET, token, T0 + MIN_FILL_MS - 1), "too_fast");
  assert.equal(checkFormToken(SECRET, token, T0 + MAX_FORM_AGE_MS + 1), "expired");
});

test("Token: Fälschungen werden abgelehnt", () => {
  const token = signFormToken(SECRET, T0);
  const later = T0 + 10_000;
  const [, signature] = token.split(".");
  assert.equal(checkFormToken(SECRET, `${T0 - 60_000}.${signature}`, later), "invalid");
  assert.equal(checkFormToken("anderes-secret", token, later), "invalid");
  assert.equal(checkFormToken(SECRET, `${token}.x`, later), "invalid");
  assert.equal(checkFormToken(SECRET, "", later), "invalid");
  assert.equal(checkFormToken(SECRET, undefined, later), "invalid");
  assert.equal(checkFormToken(SECRET, 123, later), "invalid");
});

test("IP-Hash: stabil am selben Tag, anders am nächsten Tag", () => {
  const a = hashIp(SECRET, "203.0.113.7", "2026-12-01");
  assert.equal(a, hashIp(SECRET, "203.0.113.7", "2026-12-01"));
  assert.notEqual(a, hashIp(SECRET, "203.0.113.7", "2026-12-02"));
  assert.notEqual(a, hashIp(SECRET, "203.0.113.8", "2026-12-01"));
  assert.notEqual(a, hashIp("anderes-secret", "203.0.113.7", "2026-12-01"));
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.ok(!a.includes("203"));
});

test("hourWindow rundet auf die volle Stunde ab", () => {
  assert.equal(
    hourWindow(Date.parse("2026-12-01T07:59:59Z")).toISOString(),
    "2026-12-01T07:00:00.000Z",
  );
});
