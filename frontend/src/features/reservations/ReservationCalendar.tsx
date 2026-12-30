import { useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Reservation } from "../../api/types";
import { addDays, formatTime, startOfWeek } from "../../utils/datetime";
import { useReservations } from "./queries";

export interface SlotSelection {
  date: string; // YYYY-MM-DD (lokalnie)
  startTime: string; // HH:mm
  endTime: string;
}

interface Props {
  resourceId: number;
  selected?: SlotSelection | null;
  onSelect: (selection: SlotSelection) => void;
}

interface Draft {
  dayIndex: number;
  anchor: number; // minuta, w której zaczęło się przeciąganie (zaokrąglona w dół do siatki)
  current: number; // aktualna minuta wskaźnika
  moved: boolean;
}

const START_HOUR = 8;
const END_HOUR = 18;
const HOUR_PX = 48;
const DAYS = 5;
const SNAP = 15; // minut
const CLICK_DEFAULT = 60; // minut, długość zaznaczenia po samym kliknięciu
const START_MIN = START_HOUR * 60;
const END_MIN = END_HOUR * 60;
const PX_PER_MIN = HOUR_PX / 60;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

// --- czyste funkcje pomocnicze (łatwe do przetestowania w Vitest) ---

const snapDown = (m: number) => Math.floor(m / SNAP) * SNAP;
const snapUp = (m: number) => Math.ceil(m / SNAP) * SNAP;

const toDateStr = (d: Date) => d.toLocaleDateString("sv-SE"); // YYYY-MM-DD w czasie lokalnym

const toTimeStr = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

const fromTimeStr = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m; // NaN dla pustego stringa
};

function minuteAt(clientY: number, rect: DOMRect) {
  const raw = START_MIN + (clientY - rect.top) / PX_PER_MIN;
  return Math.min(END_MIN, Math.max(START_MIN, raw));
}

// zakres zaznaczenia dla przeciągania w dół i w górę; oba końce włącznie ze swoim slotem
function toRange(anchor: number, current: number): [number, number] {
  if (current >= anchor) return [anchor, Math.max(snapUp(current), anchor + SNAP)];
  return [snapDown(current), anchor + SNAP];
}

// rezerwacja jako minuty dnia, przycięta do widocznych godzin; null, gdy poza widokiem
function reservationMinutes(r: Reservation, day: Date) {
  const gridStart = new Date(day);
  gridStart.setHours(START_HOUR, 0, 0, 0);
  const toMin = (iso: string) => START_MIN + (new Date(iso).getTime() - gridStart.getTime()) / 60_000;

  const start = Math.max(toMin(r.startUtc), START_MIN);
  const end = Math.min(toMin(r.endUtc), END_MIN);
  return end > start ? { start, end } : null;
}

// w weekend pokazujemy od razu następny tydzień
function initialWeek(): Date {
  const today = new Date();
  const week = startOfWeek(today);
  return today.getDay() === 0 || today.getDay() === 6 ? addDays(week, 7) : week;
}

const top = (min: number) => (min - START_MIN) * PX_PER_MIN;
const height = (from: number, to: number) => (to - from) * PX_PER_MIN;

export default function ReservationCalendar({ resourceId, selected, onSelect }: Props) {
  const [weekStart, setWeekStart] = useState(initialWeek);
  const [draft, setDraft] = useState<Draft | null>(null);

  const weekEnd = addDays(weekStart, DAYS);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(weekStart, i));

  const { data, isPending, isError, isFetching, refetch } = useReservations(
    resourceId,
    weekStart,
    weekEnd,
  );

  const busyFor = (day: Date) =>
    (data ?? []).flatMap((r) => {
      const m = reservationMinutes(r, day);
      return m ? [m] : [];
    });

  function isValid(dayIndex: number, start: number, end: number) {
    if (end - start < SNAP) return false;

    const slotStart = new Date(days[dayIndex]);
    slotStart.setHours(0, start, 0, 0);
    if (slotStart < new Date()) return false; // backend i tak odrzuci przeszłość

    return !busyFor(days[dayIndex]).some((b) => b.start < end && b.end > start);
  }

  // --- obsługa przeciągania ---

  function handleDown(e: ReactPointerEvent<HTMLUListElement>, dayIndex: number) {
    if (e.button !== 0) return; // tylko główny przycisk myszy lub dotyk
    const rect = e.currentTarget.getBoundingClientRect();
    const minute = minuteAt(e.clientY, rect);
    const anchor = Math.min(snapDown(minute), END_MIN - SNAP);

    e.currentTarget.setPointerCapture(e.pointerId); // zdarzenia płyną do kolumny także poza jej obrysem
    setDraft({ dayIndex, anchor, current: minute, moved: false });
  }

  function handleMove(e: ReactPointerEvent<HTMLUListElement>) {
    if (!draft) return;
    const minute = minuteAt(e.clientY, e.currentTarget.getBoundingClientRect());
    setDraft({
      ...draft,
      current: minute,
      moved: draft.moved || snapDown(minute) !== draft.anchor,
    });
  }

  function handleUp() {
    if (!draft) return;
    const { dayIndex, anchor, current, moved } = draft;
    setDraft(null);

    let start: number;
    let end: number;

    if (moved) {
      [start, end] = toRange(anchor, current);
    } else {
      // samo kliknięcie: godzina, ale nie dalej niż do kolejnej rezerwacji i końca siatki
      const nextBusyStart = busyFor(days[dayIndex])
        .filter((b) => b.start > anchor)
        .map((b) => b.start);
      start = anchor;
      end = Math.min(anchor + CLICK_DEFAULT, END_MIN, ...nextBusyStart);
    }

    if (!isValid(dayIndex, start, end)) return;

    onSelect({
      date: toDateStr(days[dayIndex]),
      startTime: toTimeStr(start),
      endTime: toTimeStr(end),
    });
  }

  // zaznaczenie z formularza, przycięte do siatki
  function selectedRange(dayIndex: number): [number, number] | null {
    if (!selected || selected.date !== toDateStr(days[dayIndex])) return null;
    const s = fromTimeStr(selected.startTime);
    const e = fromTimeStr(selected.endTime);
    if (Number.isNaN(s) || Number.isNaN(e)) return null;

    const start = Math.max(s, START_MIN);
    const end = Math.min(e, END_MIN);
    return end > start ? [start, end] : null;
  }

  const rangeLabel = `${days[0].toLocaleDateString("pl-PL", { day: "numeric", month: "long" })} – ${days[DAYS - 1].toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric" })}`;

  return (
    <section className="calendar" aria-label="Kalendarz rezerwacji">
      <div className="calendar-toolbar">
        <button type="button" onClick={() => setWeekStart(addDays(weekStart, -7))}>
          ← Poprzedni
        </button>
        <button type="button" onClick={() => setWeekStart(initialWeek())}>
          Dziś
        </button>
        <button type="button" onClick={() => setWeekStart(addDays(weekStart, 7))}>
          Następny →
        </button>
        <strong aria-live="polite">{rangeLabel}</strong>
      </div>

      <p className="muted cal-hint">Zaznacz termin, przeciągając po kalendarzu, albo kliknij wolny slot.</p>

      {isPending && <p role="status" className="state">Ładowanie kalendarza…</p>}

      {isError && (
        <div role="alert" className="alert alert-error">
          <p>Nie udało się pobrać rezerwacji.</p>
          <button type="button" onClick={() => refetch()}>Spróbuj ponownie</button>
        </div>
      )}

      {data && (
        <div className="cal-grid" aria-busy={isFetching}>
          <div className="cal-hours" aria-hidden="true">
            <div className="cal-head" />
            {HOURS.map((h) => (
              <div key={h} className="cal-hour" style={{ height: HOUR_PX }}>
                {h}:00
              </div>
            ))}
          </div>

          {days.map((day, i) => {
            const isToday = day.toDateString() === new Date().toDateString();
            const draftRange = draft?.dayIndex === i ? toRange(draft.anchor, draft.current) : null;
            const range = draftRange ?? selectedRange(i);
            const invalid = draftRange ? !isValid(i, draftRange[0], draftRange[1]) : false;

            return (
              <div key={day.toISOString()} className="cal-day">
                <div className={isToday ? "cal-head cal-today" : "cal-head"}>
                  {day.toLocaleDateString("pl-PL", { weekday: "short", day: "numeric" })}
                </div>

                <ul
                  className="cal-col"
                  style={{ height: HOURS.length * HOUR_PX }}
                  onPointerDown={(e) => handleDown(e, i)}
                  onPointerMove={handleMove}
                  onPointerUp={handleUp}
                  onPointerCancel={() => setDraft(null)}
                >
                  {data.map((r) => {
                    const m = reservationMinutes(r, day);
                    if (!m) return null;
                    return (
                      <li
                        key={r.id}
                        className="cal-event"
                        style={{ top: top(m.start), height: height(m.start, m.end) }}
                        title={`Zajęte ${formatTime(r.startUtc)}–${formatTime(r.endUtc)}`}
                      >
                        {formatTime(r.startUtc)}–{formatTime(r.endUtc)}
                        <span className="sr-only"> (zajęte)</span>
                      </li>
                    );
                  })}

                  {range && (
                    <li
                      aria-hidden="true"
                      className={invalid ? "cal-selection invalid" : "cal-selection"}
                      style={{ top: top(range[0]), height: height(range[0], range[1]) }}
                    >
                      {toTimeStr(range[0])}–{toTimeStr(range[1])}
                    </li>
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}