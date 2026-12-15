export function dateOnly(d: Date) {
  return new Intl.DateTimeFormat("zh-TW", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
export function dayDiff(target: Date, now = new Date()) {
  const tz = "Asia/Taipei";
  const parts = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year:"numeric", month:"2-digit", day:"2-digit" }).format(d);
  return Math.round((Date.parse(parts(target)) - Date.parse(parts(now))) / 86400000);
}
