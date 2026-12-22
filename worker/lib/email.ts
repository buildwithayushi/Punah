import type { Env } from "../types";

export interface ReportAlertPayload {
  reportType: "listing" | "user";
  targetLabel: string;
  reason: string;
  details?: string | null;
  adminUrl: string;
}

export function parseAdminEmails(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length > 0 && s.includes("@"));
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Best-effort Resend email alert to ADMIN_EMAILS when a new report is saved.
 * Never throws so report creation always succeeds even if email delivery fails.
 */
export async function sendAdminReportAlertEmail(
  env: Env,
  payload: ReportAlertPayload
): Promise<{ sent: boolean; reason?: string }> {
  const recipients = parseAdminEmails(env.ADMIN_EMAILS);
  const apiKey = env.RESEND_API_KEY?.trim();

  if (!apiKey || recipients.length === 0) {
    console.log(
      JSON.stringify({
        event: "report_email_skipped",
        hasApiKey: Boolean(apiKey),
        recipientCount: recipients.length,
      })
    );
    return { sent: false, reason: "not_configured" };
  }

  const from = env.RESEND_FROM_EMAIL?.trim() || "SpotDeal Alerts <onboarding@resend.dev>";
  const subject = `[SpotDeal] New ${payload.reportType} report: ${payload.reason}`;
  const text = [
    `A new ${payload.reportType} report was submitted on SpotDeal.`,
    `Target: ${payload.targetLabel}`,
    `Reason: ${payload.reason}`,
    payload.details ? `Details: ${payload.details}` : null,
    ``,
    `Review it in Admin Moderation: ${payload.adminUrl}`,
  ]
    .filter((l): l is string => l !== null)
    .join("\n");

  const html = `
    <div style="font-family:system-ui,sans-serif;line-height:1.5;color:#111;">
      <h2 style="margin:0 0 12px;">New ${escapeHtml(payload.reportType)} report on SpotDeal</h2>
      <p style="margin:4px 0;"><strong>Target:</strong> ${escapeHtml(payload.targetLabel)}</p>
      <p style="margin:4px 0;"><strong>Reason:</strong> ${escapeHtml(payload.reason)}</p>
      ${payload.details ? `<p style="margin:4px 0;"><strong>Details:</strong> ${escapeHtml(payload.details)}</p>` : ""}
      <p style="margin:16px 0 0;">
        <a href="${escapeHtml(payload.adminUrl)}" style="display:inline-block;padding:10px 16px;background:#17141d;color:#fff;text-decoration:none;border-radius:8px;">
          Open Admin Moderation
        </a>
      </p>
    </div>
  `.trim();

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: recipients,
        subject,
        text,
        html,
      }),
    });

    if (!res.ok) {
      console.log(
        JSON.stringify({ event: "report_email_failed", status: res.status })
      );
      return { sent: false, reason: `http_${res.status}` };
    }

    return { sent: true };
  } catch (err) {
    console.log(
      JSON.stringify({
        event: "report_email_error",
        name: err instanceof Error ? err.name : "UnknownError",
      })
    );
    return { sent: false, reason: "network_error" };
  }
}
