import StatusBadge from "@/components/ui/status-badge";
import { InstitutionRow } from "../types";
import InstitucionRowMenu from "./institucion-row-menu";

interface InstitucionesTableProps {
  instituciones: InstitutionRow[];
}

export default function InstitucionesTable({
  instituciones,
}: InstitucionesTableProps) {
  return (
    <table className="notion-table">
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Slug</th>
          <th>Email</th>
          <th>Teléfono</th>
          <th>Admin</th>
          <th>Usuarios</th>
          <th>Estado</th>
          <th>Creada</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {instituciones.map((inst) => {
          const admin = inst.users[0] ?? null;

          return (
            <tr key={inst.id}>
              <td className="font-medium">{inst.name}</td>
              <td className="selectable text-text-secondary">{inst.slug}</td>
              <td className="selectable">
                {inst.email ?? <span className="text-text-disabled">—</span>}
              </td>
              <td className="selectable">
                {inst.phone ?? <span className="text-text-disabled">—</span>}
              </td>
              <td>
                {admin ? (
                  <span>
                    {admin.name} {admin.lastname}
                  </span>
                ) : (
                  <span className="text-text-disabled">Sin admin</span>
                )}
              </td>
              <td>{inst._count.users}</td>
              <td>
                <StatusBadge active={inst.active} />
              </td>
              <td className="text-text-secondary">
                {new Date(inst.createdAt).toLocaleDateString("es-CO")}
              </td>
              <td className="w-10">
                <InstitucionRowMenu institucion={inst} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
