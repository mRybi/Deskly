import { GET_RESOURCES_BY_ID, RESOURCES_URL } from "../../api";
import { api } from "../../api/client";
import type { Resource, ResourceType } from "../../api/types";

export interface ResourceFilters {
  type?: ResourceType;
  search?: string;
}

export function getResources(filters: ResourceFilters, signal?: AbortSignal) {
  const params = new URLSearchParams();
  if (filters.type) params.set("type", filters.type);
  if (filters.search) params.set("search", filters.search);
  const qs = params.toString();

  return api<Resource[]>(`${RESOURCES_URL}${qs ? `?${qs}` : ""}`, { signal });
}

export function getResource(id: number, signal?: AbortSignal) {
  return api<Resource>(GET_RESOURCES_BY_ID(id), { signal });
}