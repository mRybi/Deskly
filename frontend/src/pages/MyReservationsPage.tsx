import { useState } from "react";
import { Link } from "react-router";
import { ApiError } from "../api/client";
import { useUpcomingReservations } from "../features/reservations/queries";
import { useDeleteReservation } from "../features/reservations/mutation";
import { formatTime } from "../utils/datetime";

const dayLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("pl-PL", { weekday: "long", day: "numeric", month: "long" });

export default function MyReservationsPage() {
  const { data, isPending, isError, refetch } = useUpcomingReservations();
  const remove = useDeleteReservation();
  const [confirmingId, setConfirmingId] = useState<number | null>(null);

  return (
    <section>
      <h1>Nadchodzące rezerwacje</h1>
      <p className="muted">
        Do czasu dodania logowania lista pokazuje rezerwacje wszystkich użytkowników.
      </p>

      {isPending && <p role="status" className="state">Ładowanie rezerwacji…</p>}

      {isError && (
        <div role="alert" className="alert alert-error">
          <p>Nie udało się pobrać rezerwacji.</p>
          <button type="button" onClick={() => refetch()}>Spróbuj ponownie</button>
        </div>
      )}

      {remove.isError && (
        <p role="alert" className="alert alert-error">
          {remove.error instanceof ApiError
            ? (remove.error.detail ?? remove.error.message)
            : "Nie udało się anulować rezerwacji."}
        </p>
      )}

      {data && data.length === 0 && (
        <p className="state">
          Brak nadchodzących rezerwacji. <Link to="/">Zarezerwuj zasób</Link>
        </p>
      )}

      {data && data.length > 0 && (
        <ul className="reservation-list">
          {data.map((r) => {
            const canCancel = new Date(r.startUtc) > new Date();
            const busy = remove.isPending && remove.variables === r.id;

            return (
              <li key={r.id} className="reservation-item">
                <div>
                  <strong>
                    <Link to={`/reserve/${r.resourceId}`}>{r.resourceName}</Link>
                  </strong>
                  <p className="muted">
                    {dayLabel(r.startUtc)}, {formatTime(r.startUtc)}–{formatTime(r.endUtc)}
                  </p>
                </div>

                <div className="reservation-actions">
                  {!canCancel && <span className="badge">Trwa</span>}

                  {canCancel && confirmingId !== r.id && (
                    <button
                      type="button"
                      onClick={() => {
                        remove.reset(); // chowa błąd po poprzedniej próbie
                        setConfirmingId(r.id);
                      }}
                    >
                      Anuluj
                    </button>
                  )}

                  {canCancel && confirmingId === r.id && (
                    <>
                      <span>Anulować?</span>
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={busy}
                        onClick={() =>
                          remove.mutate(r.id, { onSettled: () => setConfirmingId(null) })
                        }
                      >
                        {busy ? "Anuluję…" : "Tak, anuluj"}
                      </button>
                      <button type="button" disabled={busy} onClick={() => setConfirmingId(null)}>
                        Nie
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}