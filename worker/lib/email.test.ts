import test from "node:test";
import assert from "node:assert/strict";
import { parseAdminEmails, sendAdminReportAlertEmail } from "./email.ts";

test("parseAdminEmails trims, lowercases, and filters empties", () => {
  assert.deepEqual(parseAdminEmails(" Admin@itbhu.ac.in , , mod@itbhu.ac.in "), [
    "admin@itbhu.ac.in",
    "mod@itbhu.ac.in",
  ]);
});

test("skips gracefully without throwing when RESEND_API_KEY is missing", async () => {
  const res = await sendAdminReportAlertEmail(
    { ADMIN_EMAILS: "admin@itbhu.ac.in" } as never,
    {
      reportType: "listing",
      targetLabel: "Calculator",
      reason: "Spam",
      adminUrl: "https://spotdeal.example/admin",
    }
  );
  assert.deepEqual(res, { sent: false, reason: "not_configured" });
});

test("does not throw if Resend API fails (report save still succeeds)", async () => {
  const origFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("error", { status: 500 });
  try {
    const res = await sendAdminReportAlertEmail(
      { ADMIN_EMAILS: "admin@itbhu.ac.in", RESEND_API_KEY: "re_test_key" } as never,
      {
        reportType: "user",
        targetLabel: "Test User",
        reason: "Harassment",
        adminUrl: "https://spotdeal.example/admin",
      }
    );
    assert.deepEqual(res, { sent: false, reason: "http_500" });
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("sends email with reason and /admin link to ADMIN_EMAILS", async () => {
  const origFetch = globalThis.fetch;
  let capturedBody: Record<string, unknown> | null = null;
  let capturedAuth = "";
  globalThis.fetch = async (_url, init) => {
    capturedAuth = String((init?.headers as Record<string, string>)?.Authorization ?? "");
    capturedBody = JSON.parse(String(init?.body ?? "{}"));
    return new Response(JSON.stringify({ id: "em_1" }), { status: 200 });
  };
  try {
    const res = await sendAdminReportAlertEmail(
      { ADMIN_EMAILS: "admin@itbhu.ac.in", RESEND_API_KEY: "re_test_key" } as never,
      {
        reportType: "listing",
        targetLabel: "Casio fx-991EX",
        reason: "Misleading price",
        adminUrl: "https://spotdeal.example/admin",
      }
    );
    assert.deepEqual(res, { sent: true });
    assert.equal(capturedAuth, "Bearer re_test_key");
    assert.deepEqual(capturedBody?.["to"], ["admin@itbhu.ac.in"]);
    assert.match(String(capturedBody?.["text"]), /Misleading price/);
    assert.match(String(capturedBody?.["text"]), /https:\/\/spotdeal\.example\/admin/);
  } finally {
    globalThis.fetch = origFetch;
  }
});
