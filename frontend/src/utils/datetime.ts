// "2026-12-18" + "12:00" (czas lokalny użytkownika) -> "2026-12-18T11:00:00.000Z"
export function toUtcIso(date: string, time: string): string {
  return new Date(`${date}T${time}`).toISOString();
}

// dzisiejsza data lokalna w formacie YYYY-MM-DD (dla atrybutu min)
export function todayLocalIso(): string {
  return new Date().toLocaleDateString("sv-SE");
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pl-PL", { dateStyle: "medium", timeStyle: "short" });
}

// poniedziałek tygodnia, 00:00 czasu lokalnego
export function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7));
  return r;
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" });
}