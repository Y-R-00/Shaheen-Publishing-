const TZ = "Asia/Amman";

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("ar-JO", {
    timeZone: TZ,
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("ar-JO", { timeZone: TZ, year: "numeric", month: "long", day: "numeric" });
}

export function formatNumber(value) {
  const number = Number(value || 0);
  return number.toLocaleString("ar-JO");
}

/** ISO string -> value usable by <input type="datetime-local"> */
export function toLocalInput(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
}

/** datetime-local value -> ISO (UTC) string */
export function fromLocalInput(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString();
}

export function maskToken(token) {
  if (!token) return "—";
  if (token.length <= 10) return "••••••";
  return `${token.slice(0, 4)}••••••${token.slice(-4)}`;
}

export function safeHtml(text) {
  if (!text) return "";
  const allowed = /<\/?(b|strong|i|em|u|s|strike|del|code|pre|a|blockquote|tg-spoiler)(\s[^>]*)?>/gi;
  return text.replace(/</g, "&lt;").replace(/&lt;(\/?)(b|strong|i|em|u|s|strike|del|code|pre|a|blockquote|tg-spoiler)([^>]*)&gt;/gi, "<$1$2$3>");
}