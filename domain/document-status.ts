export type DocumentState = "archived" | "review" | "incomplete" | "no-expiry" | "expired" | "today" | "upcoming" | "valid";

export function localDate(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(instant);
  return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type)?.value).join("-");
}

export function daysBetween(start: string, end: string): number {
  return (Date.parse(end) - Date.parse(start)) / 86_400_000;
}

export function documentStatus(document: {
  expiry: string | null;
  requiresExpiry?: boolean;
  archived?: boolean;
  needsReview?: boolean;
}, today: string, windowDays = 30): DocumentState {
  if (document.archived) return "archived";
  if (document.needsReview) return "review";
  if (!document.expiry) return document.requiresExpiry ? "incomplete" : "no-expiry";
  const days = daysBetween(today, document.expiry);
  if (days < 0) return "expired";
  if (days === 0) return "today";
  if (days <= windowDays) return "upcoming";
  return "valid";
}
