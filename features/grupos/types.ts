import { Prisma } from "@prisma/client";

export type GrupoConRelaciones = Prisma.GroupGetPayload<{
  include: {
    institution: { select: { id: true; name: true } };
    director: { select: { id: true; name: true; lastname: true } };
    _count: { select: { assignments: true; enrollments: true } };
  };
}>;
