import { RESERVATION_URL } from "../../api";
import { api } from "../../api/client";
import type { CreateReservationRequest, Reservation } from "../../api/types";

export function createReservation(body: CreateReservationRequest) {
  return api<Reservation>(RESERVATION_URL, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getReservations(resourceId: number, from: Date, to: Date, signal?: AbortSignal) {
  const params = new URLSearchParams({
    resourceId: String(resourceId),
    from: from.toISOString(), // lokalna północ -> UTC z końcówką Z
    to: to.toISOString(),
  });
  return api<Reservation[]>(`${RESERVATION_URL}?${params}`, { signal });
}

export function getUpcomingReservations(signal?: AbortSignal) {
  const params = new URLSearchParams({ from: new Date().toISOString() });
  return api<Reservation[]>(`${RESERVATION_URL}?${params}`, { signal });
}

export function deleteReservation(id: number) {
  return api<void>(`${RESERVATION_URL}/${id}`, { method: "DELETE" });
}