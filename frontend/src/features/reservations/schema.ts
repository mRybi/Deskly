import { z } from "zod";

export const reservationSchema = z
  .object({
    date: z.string().min(1, "Wybierz datę."),
    startTime: z.string().min(1, "Podaj godzinę rozpoczęcia."),
    endTime: z.string().min(1, "Podaj godzinę zakończenia."),
  })
  .refine((v) => v.endTime > v.startTime, {
    message: "Koniec musi być późniejszy niż początek.",
    path: ["endTime"],
  });

export type ReservationFormValues = z.infer<typeof reservationSchema>;