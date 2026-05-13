import { Prisma } from "@prisma/client";

export type MateriaConRelaciones = Prisma.SubjectGetPayload<{
  include: {
    institution: { select: { id: true; name: true } };
    _count: { select: { assignments: true } };
  };
}>;
