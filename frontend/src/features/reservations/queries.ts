import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getReservations, getUpcomingReservations } from "./api";

export function useReservations(resourceId: number, from: Date, to: Date) {
  return useQuery({
    queryKey: ["reservations", resourceId, from.toISOString()],
    queryFn: ({ signal }) => getReservations(resourceId, from, to, signal),
    placeholderData: keepPreviousData, // przy zmianie tygodnia stary widok zostaje do czasu nowych danych
  });
}

export function useUpcomingReservations() {
  return useQuery({
    queryKey: ["reservations", "upcoming"],
    queryFn: ({ signal }) => getUpcomingReservations(signal),
  });
}