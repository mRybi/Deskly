import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getResource, getResources, type ResourceFilters } from "./api";
import { ApiError } from "../../api/client";

export function useResources(filters: ResourceFilters) {
  return useQuery({
    queryKey: ["resources", filters],
    queryFn: ({ signal }) => getResources(filters, signal),
    placeholderData: keepPreviousData, // przy zmianie filtrów stara lista zostaje widoczna, bez migania
  });
}

export function useResource(id: number) {
  return useQuery({
    queryKey: ["resources", id],
    queryFn: ({ signal }) => getResource(id, signal),
    enabled: Number.isInteger(id),
    // 404 nie ma sensu ponawiać
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 1,
  });
}