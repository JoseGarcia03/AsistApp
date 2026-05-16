import type { Prisma } from "@prisma/client";

/**
 * Tipo exacto de la consulta de lista de instituciones.
 * Se usa en la página para tipar los datos que vienen de Prisma.
 */
export type InstitutionRow = Prisma.InstitutionGetPayload<{
  include: {
    users: {
      where: { role: "ADMIN" };
      orderBy: { createdAt: "desc" };
      take: 1;
      select: { name: true; lastname: true; email: true; deletedAt: true };
    };
    _count: {
      select: { users: true };
    };
  };
}>;
