import { getStoreSettings } from "./admin-store";

export type TelegramAlertCategory =
  | "new_paid"
  | "failed"
  | "security"
  | "low_stock";

const CATEGORY_EMOJI: Record<TelegramAlertCategory, string> = {
  new_paid: "✅",
  failed: "❌",
  security: "🔐",
  low_stock: "⚠️",
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export async function sendTelegramAlert(
  category: TelegramAlertCategory,
  title: string,
  lines: string[],
  options?: { force?: boolean }
): Promise<{ sent: boolean; reason?: string }> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!botToken) {
    return { sent: false, reason: "TELEGRAM_BOT_TOKEN is not configured." };
  }

  try {
    const settings = await getStoreSettings();
    const chatId =
      settings.telegramChatId?.trim() ||
      process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();

    if (!chatId) {
      return { sent: false, reason: "No Telegram Chat ID configured." };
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

    const body = [
      `🌹 <b>Rose Data</b> • ${CATEGORY_EMOJI[category]} <b>${escapeHtml(title)}</b>`,
      ...lines.map((line) => escapeHtml(line)),
    ].join("\n");

    const res = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: body,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      }
    );

    if (!res.ok) {
      const errJson = (await res.json().catch(() => ({}))) as {
        description?: string;
      };
      return {
        sent: false,
        reason: errJson.description ?? "Telegram API rejected the request.",
      };
    }

    return { sent: true };
  } catch {
    return { sent: false, reason: "Network error sending Telegram alert." };
  }
}