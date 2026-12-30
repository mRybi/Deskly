import { useState } from "react";
import { ApiError } from "../api/client";
import type { ResourceType } from "../api/types";
import { useResources } from "../features/resources/queries";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import ResourceCard from "../features/resources/ResourceCard";

const typeFilters: { label: string; value: ResourceType | undefined }[] = [
  { label: "Wszystkie", value: undefined },
  { label: "Sale", value: "Room" },
  { label: "Biurka", value: "Desk" },
];

export default function ResourcesPage() {
  const [type, setType] = useState<ResourceType | undefined>(undefined);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const { data, isPending, isError, error, refetch, isFetching } = useResources({
    type,
    search: debouncedSearch || undefined, // pusty string nie trafia do query stringa
  });

  return (
    <section>
      <h1>Zasoby</h1>

      <div className="filters">
        {typeFilters.map((f) => (
          <button
            key={f.label}
            type="button"
            aria-pressed={type === f.value}
            onClick={() => setType(f.value)}
          >
            {f.label}
          </button>
        ))}

        <label>
          Szukaj
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nazwa zasobu"
          />
        </label>
      </div>

      {isPending && <p role="status" className="state">Ładowanie zasobów…</p>}

      {isError && (
        <div role="alert" className="alert alert-error">
          <p>
            {error instanceof ApiError
              ? error.detail ?? error.message
              : "Nie udało się połączyć z serwerem."}
          </p>
          <button type="button" onClick={() => refetch()}>
            Spróbuj ponownie
          </button>
        </div>
      )}

      {data && data.length === 0 && <p className="state">Brak zasobów dla wybranych filtrów.</p>}

      {data && data.length > 0 && (
        <ul className="resource-grid" aria-busy={isFetching}>
          {data.map((r) => (
            <ResourceCard key={r.id} resource={r} />
          ))}
        </ul>
      )}
    </section>
  );
}