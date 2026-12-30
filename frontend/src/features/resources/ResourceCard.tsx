import { Link } from "react-router";
import type { Resource, ResourceType } from "../../api/types";

const typeLabels: Record<ResourceType, string> = {
  Room: "Sala",
  Desk: "Biurko",
};

export default function ResourceCard({ resource }: { resource: Resource }) {
  return (
    <li className="resource-card">
      <h2>{resource.name}</h2>
      <p className="muted">
        {typeLabels[resource.type]} · piętro {resource.floor} · {resource.capacity}{" "}
        {resource.capacity === 1 ? "osoba" : "os."}
      </p>
      {resource.description && <p className="muted">{resource.description}</p>}
      <Link to={`/reserve/${resource.id}`} className="btn btn-primary">Zarezerwuj</Link>
    </li>
  );
}
