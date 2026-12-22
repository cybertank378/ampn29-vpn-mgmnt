export function toIsoUtcString(date: Date = new Date()): string {
  return date.toISOString();
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

export function isWithinWindow(
  now: Date,
  startAt: Date | null,
  endAt: Date | null,
): boolean {
  if (startAt && now < startAt) {
    return false;
  }
  if (endAt && now > endAt) {
    return false;
  }
  return true;
}

export function formatIndonesianDateTime(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date);
}
