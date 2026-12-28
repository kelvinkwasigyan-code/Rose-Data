import { getStoreSettings } from "./admin-store";

export type ResendAlertCategory =
  | "new_paid"
  | "failed"
  | "security"
  | "low_stock";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export async function sendResendAlert(
  category: ResendAlertCategory,
  title: string,
  lines: string[],
  options?: { force?: boolean }
): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY is not configured." };
  }

  try {
    const settings = await getStoreSettings();
    const toEmail =
      settings.alertEmail?.trim() || process.env.RESEND_ALERT_EMAIL?.trim();
    if (!toEmail) {
      return {
        sent: false,
        reason: "No Alert Email configured in Admin Settings.",
      };
    }

    if (!options?.force) {
      if (category === "new_paid" && !settings.alertNewPaid) {
        return { sent: false, reason: "New paid alerts disabled." };
      }
      if (category === "failed" && !settings.alertFailed) {
        return { sent: false, reason: "Failed fulfillment alerts disabled." };
      }
      if (category === "security" && !settings.alertSecurity) {
        return { sent: false, reason: "Security alerts disabled." };
      }
      if (category === "low_stock" && !settings.alertLowStock) {
        return { sent: false, reason: "Low stock alerts disabled." };
      }
    }

    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() ||
      "Rose Data <onboarding@resend.dev>";

    const rowsHtml = lines
      .map(
        (line) =>
          `<p style="margin:6px 0;font-size:14px;line-height:1.5;color:#2E1A22;">${escapeHtml(line)}</p>`
      )
      .join("");

    const html = `
      <div style="font-family:system-ui,-apple-system,sans-serif;background:#FFF7F9;padding:24px;">
        <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #F3DCE3;border-radius:18px;padding:24px;">
          <p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#D64572;">Rose Data Alert</p>
          <h2 style="margin:0 0 14px;font-size:20px;color:#2E1A22;">${escapeHtml(title)}</h2>
          ${rowsHtml}
          <hr style="margin:18px 0;border:none;border-top:1px solid #F3DCE3;" />
          <p style="margin:0;font-size:12px;color:#7A5965;">Sent automatically by Rose Data Operations.</p>
        </div>
      </div>
    `;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `Rose Data • ${title}`,
        html,
      }),
    });

    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as {
        message?: string;
      };
      return {
        sent: false,
        reason: errJson.message ?? "Resend API rejected the request.",
      };
    }

    return { sent: true };
  } catch {
    return { sent: false, reason: "Network error sending Resend email." };
  }
}
