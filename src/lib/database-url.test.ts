import assert from "node:assert/strict";
import test from "node:test";
import { withVerifyFullSsl } from "./database-url.ts";

test("sslmode require, prefer e verify-ca viram verify-full", () => {
  assert.equal(
    withVerifyFullSsl("postgresql://u:p@h/db?sslmode=require"),
    "postgresql://u:p@h/db?sslmode=verify-full",
  );
  assert.equal(
    withVerifyFullSsl("postgresql://u:p@h/db?sslmode=prefer&connect_timeout=10"),
    "postgresql://u:p@h/db?sslmode=verify-full&connect_timeout=10",
  );
  assert.equal(
    withVerifyFullSsl("postgresql://u:p@h/db?application_name=app&sslmode=verify-ca"),
    "postgresql://u:p@h/db?application_name=app&sslmode=verify-full",
  );
});

test("url sem sslmode ou já verify-full permanece", () => {
  assert.equal(withVerifyFullSsl("postgresql://u:p@h/db"), "postgresql://u:p@h/db");
  const full = "postgresql://u:p@h/db?sslmode=verify-full";
  assert.equal(withVerifyFullSsl(full), full);
  assert.equal(withVerifyFullSsl(undefined), undefined);
});
