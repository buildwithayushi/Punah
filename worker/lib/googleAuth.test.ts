import test from "node:test";
import assert from "node:assert/strict";
import { verifyGoogleDomainPolicy, parseStudentEmailMeta } from "./googleAuth.ts";

test("rejects gmail.com account even when email_verified is true", () => {
  const res = verifyGoogleDomainPolicy({
    email: "random.student@gmail.com",
    email_verified: true,
    hd: undefined,
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.code, "DOMAIN_NOT_ALLOWED");
});

test("rejects gmail.com account even if hd is spoofed to itbhu.ac.in", () => {
  const res = verifyGoogleDomainPolicy({
    email: "spoof@gmail.com",
    email_verified: true,
    hd: "itbhu.ac.in",
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.code, "DOMAIN_NOT_ALLOWED");
});

test("rejects itbhu.ac.in account when email_verified is false", () => {
  const res = verifyGoogleDomainPolicy({
    email: "ayushi.cse24@itbhu.ac.in",
    email_verified: false,
    hd: "itbhu.ac.in",
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.code, "EMAIL_NOT_VERIFIED");
});

test("rejects itbhu.ac.in account when hd claim is missing", () => {
  const res = verifyGoogleDomainPolicy({
    email: "ayushi.cse24@itbhu.ac.in",
    email_verified: true,
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.code, "DOMAIN_NOT_ALLOWED");
});

test("rejects subdomain spoofing like fake.itbhu.ac.in", () => {
  const res = verifyGoogleDomainPolicy({
    email: "attacker@fake.itbhu.ac.in",
    email_verified: true,
    hd: "fake.itbhu.ac.in",
  });
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.code, "DOMAIN_NOT_ALLOWED");
});

test("accepts verified @itbhu.ac.in account with matching hd claim", () => {
  const res = verifyGoogleDomainPolicy({
    email: "Ayushi.CSE24@itbhu.ac.in",
    email_verified: true,
    hd: "itbhu.ac.in",
  });
  assert.deepEqual(res, { ok: true, email: "ayushi.cse24@itbhu.ac.in" });
});

test("dev allowlist works only when devAllowAnyGoogle is explicitly true", () => {
  const blocked = verifyGoogleDomainPolicy(
    { email: "tester@gmail.com", email_verified: true },
    { devAllowAnyGoogle: false, isAllowlisted: true }
  );
  assert.equal(blocked.ok, false);

  const allowed = verifyGoogleDomainPolicy(
    { email: "tester@gmail.com", email_verified: true },
    { devAllowAnyGoogle: true, isAllowlisted: true }
  );
  assert.deepEqual(allowed, { ok: true, email: "tester@gmail.com" });
});

test("parses IIT BHU department and batch year from email", () => {
  assert.deepEqual(parseStudentEmailMeta("ayushi.met24@itbhu.ac.in"), {
    department: "met",
    batchYear: 2024,
  });
  assert.deepEqual(parseStudentEmailMeta("staff@itbhu.ac.in"), {
    department: null,
    batchYear: null,
  });
});
