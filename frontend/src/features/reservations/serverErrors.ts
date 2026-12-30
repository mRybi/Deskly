import type { UseFormSetError } from "react-hook-form";
import { ApiError } from "../../api/client";
import type { ReservationFormValues } from "./schema";

// klucze z backendu -> pola formularza
const fieldMap: Record<string, keyof ReservationFormValues> = {
  startUtc: "startTime",
  endUtc: "endTime",
};

export function applyServerError(err: unknown, setError: UseFormSetError<ReservationFormValues>) {
  if (!(err instanceof ApiError)) {
    setError("root.server", { message: "Nie udało się połączyć z serwerem." });
    return;
  }

  if (err.status === 409) {
    setError("root.server", { message: "Ten termin jest już zajęty. Wybierz inną godzinę." });
    return;
  }

  if (err.status === 400 && err.errors) {
    const unmapped: string[] = [];

    for (const [key, messages] of Object.entries(err.errors)) {
      const field = fieldMap[key];
      if (field) setError(field, { type: "server", message: messages.join(" ") });
      else unmapped.push(...messages);
    }

    if (unmapped.length > 0) setError("root.server", { message: unmapped.join(" ") });
    return;
  }

  setError("root.server", { message: err.detail ?? err.message });
}