import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useParams } from "react-router";
import { ApiError } from "../api/client";
import { useResource } from "../features/resources/queries";
import { reservationSchema, type ReservationFormValues } from "../features/reservations/schema";
import { useCreateReservation } from "../features/reservations/mutation";
import { formatDateTime, todayLocalIso, toUtcIso } from "../utils/datetime";
import { applyServerError } from "../features/reservations/serverErrors";
import ReservationCalendar, { type SlotSelection } from "../features/reservations/ReservationCalendar";

export default function ReservationPage() {
    const { resourceId } = useParams();
    const id = Number(resourceId);

    const resourceQuery = useResource(id);
    const mutation = useCreateReservation();

    const {
        register,
        handleSubmit,
        setError,
        reset,
        setValue,
        watch,
        clearErrors,
        formState: { errors },
    } = useForm<ReservationFormValues>({
        resolver: zodResolver(reservationSchema),
        defaultValues: { date: "", startTime: "", endTime: "" },
    });

    const [date, startTime, endTime] = watch(["date", "startTime", "endTime"]);

    if (!Number.isInteger(id)) return <p>Nieprawidłowy adres zasobu.</p>;
    if (resourceQuery.isPending) return <p role="status">Ładowanie…</p>;

    if (resourceQuery.isError) {
        const notFound = resourceQuery.error instanceof ApiError && resourceQuery.error.status === 404;
        return (
            <div role="alert">
                <p>{notFound ? "Nie znaleziono takiego zasobu." : "Nie udało się pobrać zasobu."}</p>
                <Link to="/">Wróć do listy</Link>
            </div>
        );
    }

    const handleSelect = (s: SlotSelection) => {
        const opts = { shouldValidate: true, shouldDirty: true };
        setValue("date", s.date, opts);
        setValue("startTime", s.startTime, opts);
        setValue("endTime", s.endTime, opts);
        clearErrors("root.server"); // stary komunikat o konflikcie nie powinien zostać po nowym wyborze
        mutation.reset(); // chowa komunikat sukcesu poprzedniej rezerwacji
    };

    const resource = resourceQuery.data;

    const onSubmit = (values: ReservationFormValues) => {
        mutation.mutate(
            {
                resourceId: id,
                startUtc: toUtcIso(values.date, values.startTime),
                endUtc: toUtcIso(values.date, values.endTime),
            },
            {
                onSuccess: () => reset(),
                onError: (err) => applyServerError(err, setError),
            },
        );
    };

    return (
        <section>
            <Link to="/">← Wróć do listy</Link>
            <h1>Rezerwacja: {resource.name}</h1>

            <div className="reserve-layout">
                <ReservationCalendar
                    resourceId={id}
                    selected={{ date, startTime, endTime }}
                    onSelect={handleSelect} />
                <div>

                    {mutation.isSuccess && (
                        <p role="status" className="alert alert-success">
                            Zarezerwowano {mutation.data.resourceName}: {formatDateTime(mutation.data.startUtc)} –{" "}
                            {formatDateTime(mutation.data.endUtc)}.
                        </p>
                    )}
                    <form onSubmit={handleSubmit(onSubmit)} noValidate className="form card">
                        <div className="field">
                            <label htmlFor="date">Data</label>
                            <input id="date" type="date" min={todayLocalIso()}
                                aria-invalid={!!errors.date} {...register("date")} />
                            {errors.date && <p role="alert" className="field-error">{errors.date.message}</p>}
                        </div>

                        <div className="field-row">
                            <div className="field">
                                <label htmlFor="startTime">Od</label>
                                <input id="startTime" type="time"
                                    aria-invalid={!!errors.startTime} {...register("startTime")} />
                                {errors.startTime && <p role="alert" className="field-error">{errors.startTime.message}</p>}
                            </div>
                            <div className="field">
                                <label htmlFor="endTime">Do</label>
                                <input id="endTime" type="time"
                                    aria-invalid={!!errors.endTime} {...register("endTime")} />
                                {errors.endTime && <p role="alert" className="field-error">{errors.endTime.message}</p>}
                            </div>
                        </div>

                        {errors.root?.server && (
                            <p role="alert" className="alert alert-error">{errors.root.server.message}</p>
                        )}

                        <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>
                            {mutation.isPending ? "Rezerwuję…" : "Zarezerwuj"}
                        </button>
                    </form>
                </div>
            </div>
        </section>
    );
}