export type ResourceType = "Room" | "Desk";

export interface Resource {
  id: number;
  name: string;
  type: ResourceType;
  floor: number;
  capacity: number;
  description: string | null;
}

export interface Reservation {
  id: number;
  resourceId: number;
  resourceName: string;
  startUtc: string; // ISO 8601 z końcówką Z
  endUtc: string;
}

export interface CreateReservationRequest {
  resourceId: number;
  startUtc: string;
  endUtc: string;
}

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string[]>; // tylko przy 400 z walidacji
}