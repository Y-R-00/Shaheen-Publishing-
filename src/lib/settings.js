import { base44 } from "@/api/base44Client";

export const DEFAULT_SETTINGS = {
  language: "ar",
  timezone: "Asia/Amman",
  default_parse_mode: "HTML",
  signature: "",
  anti_spam_enabled: true,
  flood_limit: 5,
  block_links: false,
  banned_words: "",
  warnings_limit: 3,
  ai_enabled: false,
  ai_model: "automatic",
  notify_on_fail: true,
  notify_on_success: false,
  retry_limit: 3,
};

export async function loadSettings() {
  const result = await base44.entities.AppSettings.list({ limit: 1 });
  const items = Array.isArray(result) ? result : result.items || [];
  if (items[0]) return items[0];
  return base44.entities.AppSettings.create(DEFAULT_SETTINGS);
}

export async function saveSettings(id, values) {
  if (id) return base44.entities.AppSettings.update(id, values);
  return base44.entities.AppSettings.create(values);
}