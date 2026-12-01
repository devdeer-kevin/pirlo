import assert from "node:assert/strict";
import { test } from "node:test";
import {
  SESSION_MAX_AGE_S,
  createSession,
  parseAccounts,
  readSession,
} from "./session.ts";

const SECRET = "test-secret";
const T0 = 1_796_000_000_000;
const HASH = "$2b$12$" + "a".repeat(53);

test("parseAccounts liest gültige Einträge und überspringt den Rest", () => {
  const accounts = parseAccounts(`Kevin:${HASH}, vorstand.2:${HASH},kaputt,x:kein-hash,:${HASH}`);
  assert.deepEqual([...accounts.keys()], ["kevin", "vorstand.2"]);
  assert.equal(accounts.get("kevin"), HASH);
  assert.equal(parseAccounts(undefined).size, 0);
  assert.equal(parseAccounts("").size, 0);
});

test("Sitzung: gültig bis zum Ablauf", () => {
  const session = createSession(SECRET, "kevin", T0);
  assert.equal(readSession(SECRET, session, T0 + 1000), "kevin");
  assert.equal(readSession(SECRET, session, T0 + SESSION_MAX_AGE_S * 1000 + 1), null);
});

test("Sitzung: Fälschungen werden abgelehnt", () => {
  const session = createSession(SECRET, "kevin", T0);
  const [user, expires, signature] = session.split(".");
  assert.equal(readSession("anderes-secret", session, T0), null);
  assert.equal(readSession(SECRET, `admin.${expires}.${signature}`, T0), null);
  assert.equal(readSession(SECRET, `${user}.${Number(expires) + 1}.${signature}`, T0), null);
  assert.equal(readSession(SECRET, `${user}.${expires}.`, T0), null);
  assert.equal(readSession(SECRET, "", T0), null);
  assert.equal(readSession(SECRET, undefined, T0), null);
  assert.equal(readSession(SECRET, "unsinn", T0), null);
});

test("Sitzung: Benutzername mit Punkt", () => {
  const session = createSession(SECRET, "vorstand.2", T0);
  assert.equal(readSession(SECRET, session, T0), "vorstand.2");
});
