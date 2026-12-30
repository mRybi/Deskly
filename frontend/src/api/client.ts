import type { ProblemDetails } from "./types";

export class ApiError extends Error {
  // jawne pola zamiast "constructor(public status: number)":
  // szablon Vite włącza erasableSyntaxOnly, które zabrania parameter properties
  status: number;
  detail?: string;
  errors?: Record<string, string[]>;

  constructor(status: number, title: string, detail?: string, errors?: Record<string, string[]>) {
    super(title);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.errors = errors;
  }
}

async function toApiError(res: Response): Promise<ApiError> {
  let body: ProblemDetails = {};
  try {
    body = (await res.json()) as ProblemDetails;
  } catch {
    // odpowiedź bez ciała lub nie-JSON, zostajemy przy statusie
  }
  return new ApiError(res.status, body.title ?? res.statusText, body.detail, body.errors);
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
  });

  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}